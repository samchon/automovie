import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryResultOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentTopology,
  IAutoMovieGeometryError,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsGarmentFabric as Fabric } from "../../garment/AutoMoviePhysicsGarmentFabric";
import { prepareSoftBodyDihedralAngle } from "../soft-body-bending/prepareSoftBodyDihedralAngle";
import { prepareSoftBodyDihedralGradient } from "../soft-body-bending/prepareSoftBodyDihedralGradient";
import type { IFabricBend } from "./IFabricBend";
import type { IFabricCurvature } from "./IFabricCurvature";
import type { IFabricElement } from "./IFabricElement";
import type { IFabricSide } from "./IFabricSide";
import { fabricCantilever } from "./fabricCantilever";
import { fabricStrainLimit } from "./fabricStrainLimit";
import { measureFabric } from "./measureFabric";
import { prepareFabricCurvature } from "./prepareFabricCurvature";
import { prepareFabricPotential } from "./prepareFabricPotential";
import { stepFabricCoupon } from "./stepFabricCoupon";
import { validateGarmentFabric } from "./validateGarmentFabric";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/**
 * Prepare the law of a sewn cloth.
 *
 * @reference Humanoit ab8ca9cfab (MIT), `src/clothing/nedo.js` 57-58: a hem of two plies
 *   is twice as heavy, `1 + hem`, and bends four times as hard, `1 + 3 * hem`.
 */
export function prepareGarmentFabric(
  topology: IAutoMovieGarmentTopology,
  pattern: IAutoMovieGarmentPattern,
  fabric: IAutoMovieGarmentFabric,
  support?: { stretch: number; activation: number },
): Fabric.Result<Fabric.IPrepared> {
  const errors: IAutoMovieGeometryError[] = validateGarmentFabric(fabric);
  function reject(path: string, reason: string, value: unknown): void {
    errors.push(
      ...refuseGeometry("measurement", reason, { path, value }).errors,
    );
  }
  const grains: Map<string, IAutoMovieVector2> = new Map();
  for (const { id, grain } of pattern.panels) {
    const norm: number = Math.hypot(grain.x, grain.y);
    if (!id || grains.has(id) || !(norm > 0 && Number.isFinite(norm)))
      reject(`panels[${id}].grain`, "Invalid panel or grain direction", grain);
    else grains.set(id, { x: grain.x / norm, y: grain.y / norm });
  }
  const { flat, indices, particles, panels, plies } = topology;
  const count: number = topology.masses.length;
  if (!indices.length || indices.length % 3 || flat.length !== particles.length ||
      flat.length !== panels.length)
    reject("topology", "Incomplete triangle charts", indices.length);
  const elements: IFabricElement[] = [];
  const bends: IFabricBend[] = [];
  const stencils: IFabricSide[][] = [];
  const sides: Map<string, IFabricSide> = new Map();
  /** Rest angle of each folded edge, by its particles in either direction, which both pieces of a seam share. */
  const rests: Map<string, number> = new Map();
  for (const { degrees, edges } of topology.folds ?? [])
    for (const [a, b] of edges)
      for (const [p, q] of [[a, b], [b, a]] as const)
        rests.set(`${particles[p]}:${particles[q]}`, degrees * Math.PI / 180);
  let mass: number = 0;
  let span = 0;
  for (let i: number = 0; i + 2 < indices.length; i += 3) {
    const path: string = `indices[${i}]`;
    const draw: number[] = indices.slice(i, i + 3);
    const [a, b, c] = draw.map((j: number) => flat[j]);
    const id: string = panels[draw[0]!]!;
    const grain: IAutoMovieVector2 | undefined = grains.get(id);
    const vertices: [number, number, number] = [
      particles[draw[0]!]!,
      particles[draw[1]!]!,
      particles[draw[2]!]!,
    ];
    if (!a || !b || !c || !grain || draw.some((j: number): boolean => panels[j] !== id) ||
        new Set(vertices).size !== 3 ||
        vertices.some((j: number): boolean => !(Number.isInteger(j) && j >= 0 && j < count))) {
      reject(path, "Invalid chart or particle triangle", draw);
      continue;
    }
    const x: number = b.x - a.x;
    const y: number = b.y - a.y;
    const u: number = c.x - a.x;
    const v: number = c.y - a.y;
    const det: number = x * v - y * u;
    // The signed determinant must dominate its product and subtraction errors.
    if (!(det > 8 * Number.EPSILON * (Math.abs(x * v) + Math.abs(y * u)) &&
          Number.isFinite(det))) {
      reject(path, "Singular or inverted flat metric", draw);
      continue;
    }
    // Dm^-1 times each grain axis gives the two coefficients of F = Ds Dm^-1.
    const warp: [number, number] = [
      (v * grain.x - u * grain.y) / det,
      (x * grain.y - y * grain.x) / det,
    ];
    const weft: [number, number] = [
      (-v * grain.y - u * grain.x) / det,
      (x * grain.x + y * grain.y) / det,
    ];
    const area: number = det / 2;
    if (![...warp, ...weft].every(Number.isFinite) || !(area > 0)) {
      reject(path, "Unrepresentable shape gradients", draw);
      continue;
    }
    // Plies share a stretch. Loose ones would bend as so many cloths and one solid cloth as
    // the cube of them. A sewn or interlined stack lies between, at the square.
    const stack: number = plies
      ? draw.reduce((sum, j) => sum + plies[j]!, 0) / 3
      : 1;
    elements.push({
      vertices,
      area,
      stretching: area * stack,
      folding: area * stack ** 2,
      warp,
      weft,
    });
    const stencil: IFabricSide[] = [];
    stencils.push(stencil);
    mass += area * stack * fabric.density;
    for (let k: number = 0; k < 3; ++k) {
      const j: number = (k + 1) % 3;
      const p: number = vertices[k]!;
      const q: number = vertices[j]!;
      const opposite: number = vertices[(k + 2) % 3]!;
      const from: IAutoMovieVector2 = flat[draw[k]!]!;
      const to: IAutoMovieVector2 = flat[draw[j]!]!;
      const length: number = Math.hypot(to.x - from.x, to.y - from.y);
      if (support && length > span) span = length;
      const other: IFabricSide | undefined = sides.get(`${q}:${p}`);
      if (sides.has(`${p}:${q}`) || other?.opposite === opposite) {
        reject(path, "Repeated directed side or duplicate triangle", draw);
        continue;
      }
      const point: IAutoMovieVector2 = flat[draw[(k + 2) % 3]!]!;
      const tx: number = (to.x - from.x) / length;
      const ty: number = (to.y - from.y) / length;
      const side: IFabricSide = {
        opposite,
        length,
        x: tx,
        y: ty,
        height: det / length,
        along: (point.x - from.x) * tx + (point.y - from.y) * ty,
      };
      sides.set(`${p}:${q}`, side);
      stencil.push(side);
      if (!other) continue;
      side.neighbor = other;
      other.neighbor = side;
      side.bend = bends.length;
      other.bend = bends.length;
      bends.push({
        vertices: [p, q, opposite, other.opposite],
        angle: prepareSoftBodyDihedralAngle(p, q, opposite, other.opposite),
        gradient: prepareSoftBodyDihedralGradient(
          p,
          q,
          opposite,
          other.opposite,
        ),
        // Counterclockwise faces open a positive angle toward their outer side.
        rest: rests.get(`${p}:${q}`) ?? 0,
        // The opposite corner of each side turns its face about their edge.
        levers: [
          (side.along - length) / (length * side.height) - other.along / (length * other.height),
          -side.along / (length * side.height) + (other.along - length) / (length * other.height),
          1 / side.height,
          1 / other.height,
        ],
      });
    }
  }
  if (errors.length) return { success: false, errors, value: null };
  if (!(mass > 0 &&
    Number.isFinite(mass)))
    return refuseGeometry("measurement", "Invalid fabric mass");
  const averagedFaces: number[] = [];
  const unresolvedFaces: number[] = [];
  const boundary: boolean[] = stencils.map((stencil) =>
    stencil.some((s) => !s.neighbor),
  );
  const curvature: IFabricCurvature[][] = stencils.map((stencil, i) =>
    boundary[i] ? [] : prepareFabricCurvature(stencil, i, averagedFaces),
  );
  // Chart indices instead of sewn particles prevent transporting a
  // directional tensor across a seam into a different material frame.
  const inside: Map<number, Set<number>> = new Map();
  for (let i: number = 0; i < indices.length; ++i) {
    const vertex: number = indices[i]!;
    if (boundary[Math.floor(i / 3)] && !inside.has(vertex))
      inside.set(vertex, new Set());
  }
  for (let i: number = 0; i < indices.length; ++i) {
    const face: number = Math.floor(i / 3);
    if (boundary[face]) continue;
    inside.get(indices[i]!)?.add(face);
  }
  // Peirce, "The 'Handle' of Cloth as a Measurable Quantity" (1930): the bending
  // length, over which a cloth's own weight begins to bend it. A narrower strip
  // stays straight across its width, so its hinges bear all of its bending.
  const stiff = ({ stretching, folding }: IFabricElement): number =>
    Math.cbrt(
      fabric.bending * folding / (fabric.density * stretching * Gravity.STANDARD),
    );
  for (const [i, stencil] of stencils.entries()) {
    if (!boundary[i]) continue;
    const neighbors: Set<number> = new Set();
    for (let j: number = 0; j < 3; ++j)
      for (const face of inside.get(indices[3 * i + j]!) ??
        [])
        neighbors.add(face);
    if (
      !neighbors.size &&
      stencil.every(({ neighbor, height }) => neighbor || height > stiff(elements[i]!))
    )
      unresolvedFaces.push(i);
    curvature[i] = prepareFabricCurvature(stencil, i, averagedFaces,
      Array.from(neighbors, (face) => curvature[face]!));
  }
  for (const [i, weights] of curvature.entries())
    for (const { xx, xy, yy } of weights)
      if (![xx, xy, yy].every(Number.isFinite))
        reject(`faces[${i}]`, "Unrepresentable curvature operator", [xx, xy, yy]);
  if (errors.length) return { success: false, errors, value: null };
  const material: IAutoMovieGarmentFabric = { ...fabric };
  const limit = support && support.stretch > 0
    ? fabricStrainLimit(
        support.stretch,
        Math.max(fabric.warp, fabric.weft),
        support.activation / span,
      )
    : undefined;
  return { success: true, value: {
    fabric: material, mass, averagedFaces, unresolvedFaces,
    potential: (): Fabric.IPotential => prepareFabricPotential(material, count, elements, bends, curvature, boundary, undefined, limit),
    measure: (
      positions: readonly IAutoMovieVector3[],
      normals: readonly IAutoMovieVector3[],
    ): Fabric.Result<Fabric.IMeasurement> =>
      measureFabric(material, count, elements, bends, curvature, boundary, positions, normals),
    step: (step: Fabric.IStep): Fabric.Result<Fabric.IResponse> => stepFabricCoupon(material, step),
    cantilever: (length: number, acceleration: number): Fabric.Result<number> =>
      fabricCantilever(material, length, acceleration),
  } };
}
