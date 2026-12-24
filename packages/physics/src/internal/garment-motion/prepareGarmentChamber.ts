import { AutoMovieGeometryUnitStepOperations as Step } from "@automovie/geometry";
import type {
  IAutoMovieGarmentChamber,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGarmentTerm } from "../garment-newton/IGarmentTerm";
import { AIR_DENSITY } from "../physical-air/AIR_DENSITY";
import { capGarmentRim } from "./capGarmentRim";

/**
 * Give the air under a garment one pressure, which its openings and its cloth let in and out.
 *
 * Each opening passes `Cd A √(2 Δp / ρ)`, the cloth passes in proportion to the pressure,
 * and their sum is the rate at which the space inside grows. With one opening facing the
 * wind and one behind, that is the known balance `P = P₀ A₁² / (A₁² + A₂²)`. The outer
 * pressure at an opening that the air flows into is the stagnation pressure `ρ w² / 2`, and
 * zero at the others.
 *
 * The balance counts how far its own pressure would push the cloth within the step, so a
 * light cloth cannot overshoot it.
 *
 * @reference EnergyPlus 8f12b01b68c2 (BSD-3-Clause), `src/EnergyPlus/AirflowNetwork/src/Elements.cpp`,
 * `DetailedOpening::calculate`: the orifice flow through an opening, and flow in and out
 * through different parts of it.
 */
export function prepareGarmentChamber(props: {
  indices: readonly number[];
  positions: Float64Array;
  velocities: Float64Array;
  masses: readonly number[];
  /** Boundary cycles of the cloth along its faces' winding. */
  rims: readonly (readonly number[])[];
  chamber: IAutoMovieGarmentChamber;
  /** The air at a point at an instant. */
  air: (point: IAutoMovieVector3, seconds: number) => IAutoMovieVector3;
  /** Whether a body fills a point. */
  filled: (point: IAutoMovieVector3) => boolean;
  /** Seconds per step. */
  interval: number;
  /** Pascals inside at first. Absent: none. */
  pressure?: number;
}): {
  /** Settle the pressure where the next step begins. */
  begin: (seconds: number) => void;
  /** Pascals above the still air outside. */
  pressure: () => number;
  term: IGarmentTerm;
} {
  const { indices, positions, velocities, masses, rims, chamber, air, filled, interval } = props;
  const size: number = positions.length;
  const caps: readonly number[] = rims.flatMap((cycle) =>
    capGarmentRim(cycle, positions),
  );
  const closed: readonly number[] = [...indices, ...caps];
  const weights: Float64Array = Float64Array.from(
    measureDepth(indices, positions, rims),
    (depth) => Step.smoothstep(Math.min(1, depth / chamber.band)),
  );
  const load: Float64Array = new Float64Array(size);
  /** Growth of the space inside per metre of each coordinate. */
  const growth: Float64Array = new Float64Array(size);
  /** The same for the part of the pressure that bears on the cloth. */
  const push: Float64Array = new Float64Array(size);
  const share: number = 1 - Math.exp(-interval / chamber.relaxation);
  let pressure: number = props.pressure ?? 0;

  /** Read half the cross product of a triangle's sides. */
  function facing(a: number, b: number, c: number): [number, number, number] {
    const [i, j, k] = [3 * a, 3 * b, 3 * c];
    const ux: number = positions[j]! - positions[i]!;
    const uy: number = positions[j + 1]! - positions[i + 1]!;
    const uz: number = positions[j + 2]! - positions[i + 2]!;
    const vx: number = positions[k]! - positions[i]!;
    const vy: number = positions[k + 1]! - positions[i + 1]!;
    const vz: number = positions[k + 2]! - positions[i + 2]!;
    return [
      (uy * vz - uz * vy) / 2,
      (uz * vx - ux * vz) / 2,
      (ux * vy - uy * vx) / 2,
    ];
  }

  function begin(seconds: number): void {
    let leak: number = 0;
    growth.fill(0);
    push.fill(0);
    for (let i: number = 0; i < closed.length; i += 3) {
      const corners = [closed[i]!, closed[i + 1]!, closed[i + 2]!] as const;
      const normal = facing(...corners);
      const cloth: boolean = i < indices.length;
      if (cloth) leak += Math.hypot(...normal) * chamber.permeability / TESTED;
      const depth: number = cloth
        ? (weights[corners[0]]! + weights[corners[1]]! + weights[corners[2]]!) / 3
        : 0;
      for (const corner of corners)
        for (let axis: number = 0; axis < 3; ++axis) {
          growth[3 * corner + axis]! += normal[axis]! / 3;
          push[3 * corner + axis]! += depth * normal[axis]! / 3;
        }
    }

    const openings: { area: number; outer: number; corners: readonly [number, number, number]; way: [number, number, number] }[] = [];
    for (let i: number = 0; i < caps.length; i += 3) {
      const corners = [caps[i]!, caps[i + 1]!, caps[i + 2]!] as const;
      const normal = facing(...corners);
      const area: number = Math.hypot(...normal);
      if (!area) continue;
      const way: [number, number, number] = [
        normal[0] / area,
        normal[1] / area,
        normal[2] / area,
      ];
      const mean = (rows: Float64Array): IAutoMovieVector3 => {
        const row = (axis: number): number =>
          (rows[3 * corners[0] +
            axis]! +
            rows[3 * corners[1] +
            axis]! +
            rows[3 * corners[2] +
            axis]!) /
            3;
        return { x: row(0), y: row(1), z: row(2) };
      };
      const flow: IAutoMovieVector3 = air(mean(positions), seconds);
      const edge: IAutoMovieVector3 = mean(velocities);
      const inward: number = -((flow.x -
        edge.x) * way[0] +
        (flow.y -
        edge.y) * way[1] +
        (flow.z -
        edge.z) * way[2]);
      openings.push({
        corners,
        way,
        area: area * openness(corners),
        outer: inward > 0 ? AIR_DENSITY * inward ** 2 / 2 : 0,
      });
    }

    let rate: number = 0;
    let response: number = 0;
    for (let i: number = 0; i < size; ++i) {
      rate += growth[i]! * velocities[i]!;
      response += interval * growth[i]! * push[i]! / masses[Math.floor(i / 3)]!;
    }
    response = Math.max(0, response);
    const surplus = (inside: number): number => openings.reduce((
      sum,
      { area, outer },
    ) =>
      sum + DISCHARGE * area * Math.sign(outer - inside) * Math.sqrt(2 * Math.abs(outer - inside) / AIR_DENSITY),
      -leak * inside - rate - response * (inside - pressure));
    const balance: number = findBalance(surplus);
    pressure += share * (balance - pressure);

    load.set(push);
    for (let i: number = 0; i < size; ++i) load[i]! *= pressure;
    for (const { area, outer, corners, way } of openings) {
      if (pressure <= outer) continue;
      // The air leaves at √(2 Δp / ρ), so its momentum per second is 2 Cd A Δp.
      const thrust: number = chamber.turn * 2 * DISCHARGE * area * (pressure -
        outer) /
        3;
      for (const corner of corners)
        for (let axis: number = 0; axis < 3; ++axis)
          load[3 * corner +
          axis]! += thrust * way[axis]!;
    }
    for (let i: number = 0; i < size; ++i) load[i]! *= interval * interval;
  }

  /** Share of a triangle that no body fills, by the centroids of its even parts. */
  function openness(corners: readonly [number, number, number]): number {
    let open: number = 0;
    for (let i: number = 0; i < GRID; ++i)
      for (let j: number = 0; j < GRID - i; ++j)
        for (const offset of j < GRID - i - 1 ? [1 / 3, 2 / 3] : [1 / 3]) {
          const [b, c] = [(i + offset) / GRID, (j + offset) / GRID];
          const at = (axis: number): number => (1 -
            b -
            c) * positions[3 * corners[0] +
            axis]! +
            b * positions[3 * corners[1] +
              axis]! + c * positions[3 * corners[2] +
              axis]!;
          if (!filled({ x: at(0), y: at(1), z: at(2) })) ++open;
        }
    return open / GRID ** 2;
  }

  return {
    begin,
    pressure: () => pressure,
    term: {
      energy: (): number => {
        let sum: number = 0;
        for (let i: number = 0; i < size; ++i) sum -= load[i]! * positions[i]!;
        return sum;
      },
      force: (gradient): void => {
        for (let i: number = 0; i < size; ++i) gradient[i]! -= load[i]!;
      },
      stiffen: (): void => {},
    },
  };
}

/** Discharge coefficient of an opening with sharp edges, in turbulent flow. */
const DISCHARGE: number = 0.6;

/** Pressure across the cloth at which ISO 9237 measures its permeability, in pascals. */
const TESTED: number = 100;

/** Sides of the grid of points that tells how much of a cap triangle a body fills. */
const GRID: number = 3;

/** Find where a falling function crosses zero, by halving an interval that holds the place. */
function findBalance(surplus: (pressure: number) => number): number {
  if (!surplus(0)) return 0;
  const sign: number = Math.sign(surplus(0));
  let near: number = 0;
  let far: number = sign;
  while (sign * surplus(far) > 0) {
    near = far;
    far *= 2;
  }
  for (;;) {
    const middle: number = (near + far) / 2;
    if (middle === near || middle === far) return middle;
    if (sign * surplus(middle) > 0) near = middle;
    else far = middle;
  }
}

/** Metres along the cloth's edges from each particle to the nearest rim. */
function measureDepth(
  indices: readonly number[],
  positions: Float64Array,
  rims: readonly (readonly number[])[],
): Float64Array {
  const depth: Float64Array = new Float64Array(positions.length / 3).fill(
    Infinity,
  );
  for (const rim of rims) for (const particle of rim) depth[particle] = 0;
  for (let moved: boolean = true; moved;) {
    moved = false;
    for (let i: number = 0; i < indices.length; ++i) {
      const a: number = indices[i]!;
      const b: number = indices[i % 3 === 2 ? i - 2 : i + 1]!;
      const length: number = Math.hypot(
        positions[3 * a]! - positions[3 * b]!,
        positions[3 * a + 1]! - positions[3 * b + 1]!,
        positions[3 * a + 2]! - positions[3 * b + 2]!,
      );
      for (const [from, to] of [[a, b], [b, a]] as const)
        if (depth[from]! + length < depth[to]!) {
          depth[to] = depth[from]! + length;
          moved = true;
        }
    }
  }
  return depth;
}
