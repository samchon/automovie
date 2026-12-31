import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import type { IFinding } from "../findings/IFinding";
import { createFinding } from "../findings/createFinding";
import { TAUT_ROUNDING } from "./TAUT_ROUNDING";
import { solveSpanPull } from "./solveSpanPull";

/**
 * Settle a chain of straight pieces between two holds under its weight and standing loads.
 *
 * A piece turns freely at its ends. So half of its weight bears on each of them, and a load
 * within it bears on both by the lever rule.
 *
 * `strays` bounds what a resistance to bending changes. The stiff cord rests at no more
 * energy than the limp one has with its bends, `E = Σ k (1 − cos t)`. Its potential without
 * them therefore exceeds the least one by at most `E`. That excess is at least
 * `|change of a piece|² T / (2 r)`, summed over the pieces with the pull `T` and the length
 * `r`. With `C = Σ r / T`, the inequality of Cauchy from both holds leaves each point
 * within `√(C E / 2)`.
 *
 * @param work Charged the pieces and loads before they are read, and each pass of the search.
 */
export function settleCordSpan(
  props: AutoMoviePhysicsCordMechanics.ISpanProps,
  work?: IAutoMovieWorkObserver,
): IAutoMovieStagingResult<
  AutoMoviePhysicsCordMechanics.ISettledSpan,
  AutoMoviePhysicsCordMechanics.ISettledSpan | null
> {
  const { from, to, lengths, density, stretch, bend, gravity, loads } = props;
  work?.debit("operations", lengths.length + loads.length);
  const errors: IFinding[] = [];
  const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(to, from);
  const apart: number = AutoMovieGeometryVector3.length(way);
  // Subtracting opposite places can overflow.
  if (apart === Infinity)
    errors.push(createFinding(
      PRODUCER, "range", null, "a representable distance of the holds",
      "The distance of the holds exceeds the numerical range.",
      "Check both places and their units.",
    ));
  if (lengths.length < 2)
    errors.push(createFinding(
      PRODUCER, "range", lengths.length, "at least 2 pieces",
      `The cord has ${lengths.length} pieces between its holds.`,
      "Divide the cord, so that a point between the holds can carry a load.",
    ));
  /** Unstretched length before each piece, and the whole at the end. */
  const ways: Float64Array = new Float64Array(lengths.length + 1);
  let measured: boolean = true;
  for (const [piece, length] of lengths.entries()) {
    ways[piece + 1] = ways[piece]! + length;
    if (length > 0 && length < Infinity) continue;
    measured = false;
    errors.push(createFinding(
      PRODUCER, "range", length, "a finite positive length of a piece in m",
      `Piece ${piece} is ${length} m long.`, "Check the lengths of the pieces.",
    ));
  }
  const whole: number = ways[lengths.length]!;
  if (density <= 0 || density === Infinity)
    errors.push(createFinding(
      PRODUCER, "range", density, "a finite positive density in kg/m",
      `The density is ${density} kg/m.`, "Supply the mass of one metre of the cord.",
    ));
  if (stretch !== null && stretch <= 0)
    errors.push(createFinding(
      PRODUCER, "range", stretch, "a positive stretch in N, or null",
      `The force for each unit of strain is ${stretch} N.`,
      "Supply a positive force, or null for a cord that does not stretch.",
    ));
  if (bend < 0 || bend === Infinity)
    errors.push(createFinding(
      PRODUCER, "range", bend, "a finite nonnegative bend in N·m²",
      `The resistance to bending is ${bend} N·m².`, "Supply a nonnegative resistance.",
    ));
  const scale: number = Math.max(
    Math.abs(gravity.x), Math.abs(gravity.y), Math.abs(gravity.z),
  );
  if (scale === 0 || scale === Infinity)
    errors.push(createFinding(
      PRODUCER, "range", scale, "a finite nonzero gravity vector in m/s²",
      `A greatest gravity component of ${scale} m/s² gives no weight at rest.`,
      "Supply the gravity vector.",
    ));
  for (const [index, { mass, at }] of loads.entries()) {
    if (mass === null)
      errors.push(createFinding(
        PRODUCER, "missing", index, "the mass of each load in kg",
        `The mass of load ${index} is not known, and the cord hangs by it.`,
        "State the mass.", "error",
      ));
    else if (mass < 0 || mass === Infinity)
      errors.push(createFinding(
        PRODUCER, "range", mass, "a finite nonnegative mass in kg",
        `Load ${index} has ${mass} kg.`, "Check the mass of the load.",
      ));
    if (measured && (at < 0 || at > whole))
      errors.push(createFinding(
        PRODUCER, "range", at, `a place from 0 to ${whole} m along the cord`,
        `Load ${index} lies at ${at} m along a cord of ${whole} m.`,
        "Place the load between the holds.",
      ));
  }
  if (errors.length > 0) return { success: false, value: null, errors };

  const turned: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(gravity, -1 / scale);
  const size: number = AutoMovieGeometryVector3.length(turned);
  const up: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(turned, 1 / size);
  const rise: number = AutoMovieGeometryVector3.dot(way, up);
  const flat: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(way, up, -rise);
  const across: number = AutoMovieGeometryVector3.length(flat);

  /** Mass on each point, that of the holds left at 0. */
  const masses: Float64Array = new Float64Array(lengths.length + 1);
  for (let point: number = 1; point < lengths.length; ++point)
    masses[point] = density * ((lengths[point - 1]! + lengths[point]!) / 2);
  const spots: readonly ISpot[] = loads.map(({ at }) => spotOf(ways, lengths, at));
  for (const [index, { piece, share }] of spots.entries()) {
    const mass: number = loads[index]!.mass!;
    if (piece > 0) masses[piece]! += mass * (1 - share);
    if (piece + 1 < lengths.length) masses[piece + 1]! += mass * share;
  }
  const mass: number = masses.reduce((sum, own) => sum + own, 0);
  const weight: number = mass * scale * size;
  const soft: number = stretch === null ? 0 : weight / stretch;
  // Sums and products of admitted measurements can overflow or vanish, and so can the pull
  // that stretches a cord from hold to hold.
  if (
    whole === Infinity || weight === 0 || weight === Infinity || soft === Infinity ||
    (soft > 0 && apart / whole / soft === Infinity)
  )
    return {
      success: false,
      value: null,
      errors: [createFinding(
        PRODUCER, "range", null, "a representable length, weight and pull",
        "The length, the weight or the pull of the loaded cord leaves the numerical range.",
        "Check the magnitudes and units of the measurements.",
      )],
    };
  // The unit vertical and the products leave this distance within 16 ulps of the whole one.
  if (across <= 16 * Number.EPSILON * apart)
    errors.push(createFinding(
      PRODUCER, "conflict", across, "holds beside each other",
      `The holds are ${apart} m apart and ${across} m beside each other. The cord hangs folded between them.`,
      "Move the holds apart across the direction of gravity.",
    ));
  if (soft === 0 && whole <= apart * (1 + TAUT_ROUNDING))
    errors.push(createFinding(
      PRODUCER, "conflict", whole, `more than ${apart} m of cord`,
      `A cord of ${whole} m that does not stretch has no slack between holds that are ${apart} m apart. No pull carries a load across it.`,
      "Lengthen the cord, bring the holds together, or state how it stretches.",
    ));
  if (errors.length > 0) return { success: false, value: null, errors };

  const shares: Float64Array = Float64Array.from(lengths, (length) => length / whole);
  const sums: Float64Array = new Float64Array(lengths.length);
  for (let piece: number = 1; piece < sums.length; ++piece)
    sums[piece] = sums[piece - 1]! + masses[piece]! / mass;
  const found: ReturnType<typeof solveSpanPull> = solveSpanPull(
    shares, sums, soft, across / whole, rise / whole, work,
  );
  if (found.type === "folded")
    return {
      success: false,
      value: null,
      errors: [createFinding(
        PRODUCER, "conflict", lengths[found.piece]!, "pieces that a pull holds straight",
        `Piece ${found.piece} of ${lengths[found.piece]} m is too long for the others to pull it straight over ${across} m. The cord hangs folded.`,
        "Divide the cord into shorter pieces, or bring less of it between the holds.",
      )],
    };

  const along: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(flat, 1 / across);
  const points: IAutoMovieVector3[] = [from];
  let level: number = 0;
  let height: number = 0;
  let energy: number = 0;
  let give: number = 0;
  let last: readonly [u: number, v: number] | null = null;
  for (let piece: number = 0; piece < lengths.length; ++piece) {
    const lift: number = found.up + sums[piece]!;
    const pull: number = AutoMovieGeometryMath.hypot(found.level, lift);
    const u: number = found.level / pull;
    const v: number = lift / pull;
    const length: number = lengths[piece]! * (1 + soft * pull);
    level += length * u;
    height += length * v;
    points.push(piece + 1 === lengths.length
      ? to
      : AutoMovieGeometryVector3.addScaled(
          AutoMovieGeometryVector3.addScaled(from, along, level),
          up,
          height,
        ));
    give += length / pull;
    if (last !== null) {
      // 1 - cos t is half the square of the chord between both directions.
      const [du, dv]: readonly [number, number] = [u - last[0], v - last[1]];
      energy += (bend * (du * du + dv * dv)) / (lengths[piece - 1]! + lengths[piece]!);
    }
    last = [u, v];
  }
  const value: AutoMoviePhysicsCordMechanics.ISettledSpan = {
    points,
    places: spots.map(({ piece, share }) => {
      const begin: IAutoMovieVector3 = points[piece]!;
      return AutoMovieGeometryVector3.addScaled(
        begin,
        AutoMovieGeometryVector3.subtract(points[piece + 1]!, begin),
        share,
      );
    }),
    strays: Math.sqrt(give / weight) * Math.sqrt(energy / 2),
  };
  if (!found.settles)
    errors.push(createFinding(
      PRODUCER, "undecided", found.miss * whole, "a cord that reaches both holds",
      `The search for the rest of the cord ended ${found.miss * whole} m from the second hold. Its last piece takes up that distance.`,
      "Check the magnitudes of the lengths, the loads and the stretch.",
    ));
  for (const [index, { speed }] of loads.entries())
    if (speed !== 0)
      errors.push(createFinding(
        PRODUCER, "undecided", speed, "loads that stand still",
        `Load ${index} moves at ${speed} m/s. The cord is given as it hangs while every load stands at its place. What the motion adds is not bounded.`,
        "Simulate the cord with the moving load, or accept the state at rest.",
      ));
  return errors.length > 0
    ? { success: false, value, errors }
    : { success: true, value };
}

/** Where a load lies on the chain. */
interface ISpot {
  readonly piece: number;

  /** Share of the piece before it, from 0 to 1. */
  readonly share: number;
}

/** Find the last piece that begins at or before a place along the cord. */
function spotOf(ways: Float64Array, lengths: readonly number[], at: number): ISpot {
  let piece: number = 0;
  let after: number = ways.length - 1;
  while (after - piece > 1) {
    const middle: number = (piece + after) >> 1;
    if (ways[middle]! <= at) piece = middle;
    else after = middle;
  }
  // The sum of the lengths can round a short piece away, so its own length divides.
  return { piece, share: Math.min(1, (at - ways[piece]!) / lengths[piece]!) };
}

const PRODUCER: string = "AutoMoviePhysicsCordMechanics.settleSpan";
