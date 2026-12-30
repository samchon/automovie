import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsSurfaceGap } from "../../services/AutoMoviePhysicsSurfaceGap";
import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import type { IGapSide } from "./IGapSide";
import type { IGapTurn } from "./IGapTurn";
import type { IGapWay } from "./IGapWay";
import { measureSurfaceGap } from "./measureSurfaceGap";
import { placeGapTurn } from "./placeGapTurn";
import { readGapSide } from "./readGapSide";
import { stepGapBoxes } from "./stepGapBoxes";

/**
 * Bound when two unbent surfaces may meet on their ways, by steps that no point can cross the
 * gap in.
 *
 * The steps go on from the beginning and back from the end, for a gap at the end holds backwards
 * as one at the beginning holds forwards. Boxes are tried first, and triangles from the moments
 * on at which the boxes no longer part. A side ends where the surfaces touch within the
 * tolerance.
 *
 * @param tolerance Metres that a pair which moves as one may move against each other.
 * @returns The time between the two sides, or `null` where they come together.
 */
export function boundTurningMeeting(
  a: IGapWay,
  b: IGapWay,
  tolerance: number,
): AutoMoviePhysicsSurfaceGap.IMeeting | null {
  const unsure: number = upperSum(a.unsure, b.unsure);
  // The change in relative placement can include both endpoint errors.
  const room: number = lowerSum(lowerSum(tolerance, -unsure), -unsure);
  if (room >= 0 && moveAsOne(a.slots, b.slots, room)) return null;
  const one: IGapTurn | null = a.turn();
  if (one === null) return { from: 0, to: 1 };
  const other: IGapTurn | null = b.turn();
  if (other === null) return { from: 0, to: 1 };
  const least: number = upperSum(unsure, upperSum(one.off, other.off));
  if (least === Infinity) return { from: 0, to: 1 };
  const relative = upperHypot3(
    difference(one.way[0]!, other.way[0]!),
    difference(one.way[1]!, other.way[1]!),
    difference(one.way[2]!, other.way[2]!),
  );
  const remaining = lowerSum(lowerSum(tolerance, -least), -least);
  if (relative <= remaining && sharedTurnDrift(one, other) <= lowerSum(remaining, -relative))
    return null;
  /** Metres by which the gap may close in the whole time. */
  const speed: number = upperSum(
    relative,
    upperSum(upperProduct(one.angle, one.radius), upperProduct(other.angle, other.radius)),
  );
  if (speed === Infinity) return { from: 0, to: 1 };

  /** The share of the time that the boxes prove from the beginning of two motions on. */
  function stepBoxes(first: IGapTurn, second: IGapTurn): number {
    let share: number = 0;
    for (let step: number = 0; step < BOX_STEPS && share < 1; ++step) {
      const on: number = stepGapBoxes(first, second, share, least, TURN_FRAME_A, TURN_FRAME_B);
      share = lowerSum(share, on);
      if (on * speed <= tolerance) break;
    }
    return share;
  }
  let from: number = stepBoxes(one, other);
  if (from >= 1) return null;
  let to: number = upperSum(1, -stepBoxes(a.reverse()!, b.reverse()!));
  if (to <= from) return null;

  const sideA: IGapSide = readGapSide(a.slots[0]);
  const sideB: IGapSide = readGapSide(b.slots[0]);
  const posedSideA: IGapSide = { tree: sideA.tree, points: sideA.points, frame: TURN_FRAME_A };
  const posedSideB: IGapSide = { tree: sideB.tree, points: sideB.points, frame: TURN_FRAME_B };
  /** Metres that they keep at a moment beyond the least, 0 where that is not known. */
  function measureRoom(share: number, enough: number): number {
    placeGapTurn(one!, share, TURN_FRAME_A);
    placeGapTurn(other!, share, TURN_FRAME_B);
    const gap: number | null = measureSurfaceGap(
      posedSideA,
      posedSideB,
      least,
      upperSum(enough, least),
    );
    return gap === null ? 0 : lowerSum(gap, -least);
  }
  let after: number = Infinity;
  let before: number = Infinity;
  for (let step: number = 0; step < SURFACE_STEPS && Math.max(after, before) > tolerance; ++step) {
    if (before > tolerance) {
      const rest: number = upperProduct(upperSum(to, -from), speed);
      before = measureRoom(to, rest);
      if (before > rest) return null;
      if (before > 0) to = upperSum(to, -advance(before, speed));
    }
    if (after > tolerance) {
      const rest: number = upperProduct(upperSum(to, -from), speed);
      after = measureRoom(from, rest);
      if (after > rest) return null;
      if (after > 0) from = lowerSum(from, advance(after, speed));
    }
  }
  return { from, to };
}

/** Steps of the boxes from each side. They change only what is left to the triangles. */
const BOX_STEPS: number = 16;

/** Steps of the triangles from each side, each a descent of both trees. */
const SURFACE_STEPS: number = 8;

function advance(room: number, speed: number): number {
  const share: number = room / speed;
  return share === 0 ? 0 : AutoMovieGeometryMath.adjacentFloat64(share, false);
}

function difference(a: number, b: number): number {
  return a >= b ? upperSum(a, -b) : upperSum(b, -a);
}

/**
 * In the shared rotating frame the initial centre offset d sweeps an
 * arc of length angle * |pole x d|. The difference of the two straight
 * centre displacements contributes separately, with unchanged norm.
 */
function sharedTurnDrift(a: IGapTurn, b: IGapTurn): number {
  if (a.angle !== b.angle) return Infinity;
  if (a.angle === 0) return 0;
  const p = a.pole;
  for (let k = 0; k < 3; ++k)
    if (p[k] !== b.pole[k]) return Infinity;
  const x = a.start[0]! - b.start[0]!;
  const y = a.start[1]! - b.start[1]!;
  const z = a.start[2]! - b.start[2]!;
  const scale = Math.abs(x) + Math.abs(y) + Math.abs(z);
  if (scale === Infinity) return Infinity;
  const radial = upperHypot3(
    p[1]! * z - p[2]! * y,
    p[2]! * x - p[0]! * z,
    p[0]! * y - p[1]! * x,
  );
  // Include normalization, centre subtraction and both products per component.
  const error = 16 * (Number.EPSILON * scale + Number.MIN_VALUE);
  return upperProduct(a.angle, upperSum(radial, error));
}

/**
 * With fixed frames the relative translation is linear. A common turn
 * at the endpoints does not suffice because the two centres follow chords.
 */
function moveAsOne(
  [a, toA]: readonly [ICrossingSlot, ICrossingSlot],
  [b, toB]: readonly [ICrossingSlot, ICrossingSlot],
  tolerance: number,
): boolean {
  for (let i: number = 0; i < 9; ++i)
    if (a.place[i] !== toA.place[i] || b.place[i] !== toB.place[i]) return false;
  function drift(i: number): number {
    const start: number = a.place[i]!;
    const end: number = toA.place[i]!;
    const otherStart: number = b.place[i]!;
    const otherEnd: number = toB.place[i]!;
    const lo: number = lowerSum(end, -start);
    const hi: number = upperSum(end, -start);
    const otherLo: number = lowerSum(otherEnd, -otherStart);
    const otherHi: number = upperSum(otherEnd, -otherStart);
    // A difference larger than binary64 cannot certify shared motion.
    if (hi === Infinity || otherHi === Infinity || lo === -Infinity || otherLo === -Infinity)
      return Infinity;
    return Math.max(upperSum(hi, -otherLo), upperSum(otherHi, -lo));
  }
  return upperHypot3(drift(9), drift(10), drift(11)) <= tolerance;
}

const TURN_FRAME_A: Float64Array = new Float64Array(12);
const TURN_FRAME_B: Float64Array = new Float64Array(12);
