import type { AutoMoviePhysicsSurfaceGap } from "../../services/AutoMoviePhysicsSurfaceGap";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import type { IGapSide } from "./IGapSide";
import type { IGapTurn } from "./IGapTurn";
import type { IGapWay } from "./IGapWay";
import { invertGapFrame } from "./invertGapFrame";
import { joinGapFrames } from "./joinGapFrames";
import { measureGapShift } from "./measureGapShift";
import { measureSurfaceGap } from "./measureSurfaceGap";
import { placeGapTurn } from "./placeGapTurn";
import { readGapSide } from "./readGapSide";
import { reverseGapTurn } from "./reverseGapTurn";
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
  if (moveAsOne(a.slots, b.slots, tolerance)) return null;
  const one: IGapTurn | null = a.turn();
  const other: IGapTurn | null = b.turn();
  if (one === null || other === null) return { from: 0, to: 1 };
  const least: number = a.unsure + b.unsure + one.off + other.off;
  const wx: number = other.way[0]! - one.way[0]!;
  const wy: number = other.way[1]! - one.way[1]!;
  const wz: number = other.way[2]! - one.way[2]!;
  /** Metres by which the gap may close in the whole time. */
  const speed: number =
    Math.sqrt(wx * wx + wy * wy + wz * wz) +
    one.angle * one.radius +
    other.angle * other.radius;

  /** The share of the time that the boxes prove from the beginning of two motions on. */
  function stepBoxes(first: IGapTurn, second: IGapTurn): number {
    let share: number = 0;
    for (let step: number = 0; step < BOX_STEPS && share < 1; ++step) {
      const on: number = stepGapBoxes(first, second, share, least);
      share += on;
      if (on * speed <= tolerance) break;
    }
    return share;
  }
  let from: number = stepBoxes(one, other);
  if (from >= 1) return null;
  let to: number = 1 - stepBoxes(reverseGapTurn(one), reverseGapTurn(other));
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
      enough + least,
    );
    return gap === null ? 0 : gap - least;
  }
  let after: number = Infinity;
  let before: number = Infinity;
  for (let step: number = 0; step < SURFACE_STEPS && Math.max(after, before) > tolerance; ++step) {
    if (before > tolerance) {
      const rest: number = (to - from) * speed;
      before = measureRoom(to, rest);
      if (before > rest) return null;
      if (before > 0) to -= before / speed;
    }
    if (after > tolerance) {
      const rest: number = (to - from) * speed;
      after = measureRoom(from, rest);
      if (after > rest) return null;
      if (after > 0) from += after / speed;
    }
  }
  return { from, to };
}

/** Steps of the boxes from each side. They change only what is left to the triangles. */
const BOX_STEPS: number = 16;

/** Steps of the triangles from each side, each a descent of both trees. */
const SURFACE_STEPS: number = 8;

/** Whether the second surface keeps its place in the frame of the first one. */
function moveAsOne(
  [a, toA]: readonly [ICrossingSlot, ICrossingSlot],
  [b, toB]: readonly [ICrossingSlot, ICrossingSlot],
  tolerance: number,
): boolean {
  const inverse: Float64Array | null = invertGapFrame(toA.place, TURN_INV);
  if (inverse === null) return false;
  const mid: Float64Array = joinGapFrames(a.place, inverse, TURN_MID);
  const back: Float64Array = joinGapFrames(mid, toB.place, TURN_BACK);
  return measureGapShift(b.extent, b.place, back) <= tolerance;
}

const TURN_INV: Float64Array = new Float64Array(12);
const TURN_MID: Float64Array = new Float64Array(12);
const TURN_BACK: Float64Array = new Float64Array(12);
const TURN_FRAME_A: Float64Array = new Float64Array(12);
const TURN_FRAME_B: Float64Array = new Float64Array(12);
