import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import type { IGapSide } from "./IGapSide";
import type { IGapTurn } from "./IGapTurn";
import { invertGapFrame } from "./invertGapFrame";
import { joinGapFrames } from "./joinGapFrames";
import { measureGapShift } from "./measureGapShift";
import { measureSurfaceGap } from "./measureSurfaceGap";
import { placeGapTurn } from "./placeGapTurn";
import { readGapSide } from "./readGapSide";
import { readGapTurn } from "./readGapTurn";
import { stepGapBoxes } from "./stepGapBoxes";

/**
 * Prove that two unbent surfaces do not meet on their ways, by steps that no point can cross the
 * gap in.
 *
 * Boxes are tried first and triangles from the moment on at which the boxes no longer part. When
 * the steps run out, nothing is proven.
 *
 * @param ends The two surfaces at the beginning and at the end.
 * @param unsure Metres by which the places at the ends may be wrong.
 * @param tolerance Metres that a pair which moves as one may move against each other.
 */
export function proveTurningPassage(
  [[a, toA], [b, toB]]: readonly (readonly [ICrossingSlot, ICrossingSlot])[],
  unsure: number,
  tolerance: number,
): boolean {
  if (moveAsOne(a!, toA!, b!, toB!, tolerance)) return true;
  const one: IGapTurn | null = readGapTurn(a!.extent, a!.place, toA!.place);
  const other: IGapTurn | null = readGapTurn(b!.extent, b!.place, toB!.place);
  if (one === null || other === null) return false;
  const least: number = unsure + one.off + other.off;
  let share: number = 0;
  for (let step: number = 0; step < BOX_STEPS && share < 1; ++step) {
    const on: number = stepGapBoxes(one, other, share, least);
    if (on === 0) break;
    share += on;
  }
  if (share >= 1) return true;

  const way: Float64Array = other.way.map(
    (value: number, i: number): number => value - one.way[i]!,
  );
  /** Metres by which the gap may close in the whole time. */
  const speed: number =
    Math.sqrt(way[0]! * way[0]! + way[1]! * way[1]! + way[2]! * way[2]!) +
    one.angle * one.radius +
    other.angle * other.radius;
  const sideA: IGapSide = readGapSide(a!);
  const sideB: IGapSide = readGapSide(b!);
  const measure = (at: number, enough: number): number | null =>
    measureSurfaceGap(
      { ...sideA, frame: placeGapTurn(one, at) },
      { ...sideB, frame: placeGapTurn(other, at) },
      least,
      enough,
    );
  const whole: number = (1 - share) * speed + least;
  const atEnd: number | null = measure(1, whole);
  if (atEnd === null) return false;
  for (let step: number = 0; step < SURFACE_STEPS; ++step) {
    const rest: number = (1 - share) * speed;
    // The gap at the end holds backwards as the one at hand holds forwards.
    if (atEnd - least > rest) return true;
    const here: number | null = measure(share, rest + least);
    if (here === null) return false;
    if (here - least + (atEnd - least) > rest) return true;
    share += (here - least) / speed;
  }
  return false;
}

/** Steps of the boxes. They change only what is left to the triangles. */
const BOX_STEPS: number = 16;

/** Steps of the triangles, each a descent of both trees. */
const SURFACE_STEPS: number = 8;

/** Whether the second surface keeps its place in the frame of the first one. */
function moveAsOne(
  a: ICrossingSlot,
  toA: ICrossingSlot,
  b: ICrossingSlot,
  toB: ICrossingSlot,
  tolerance: number,
): boolean {
  const inverse: Float64Array | null = invertGapFrame(toA.place);
  if (inverse === null) return false;
  const back: Float64Array = joinGapFrames(joinGapFrames(a.place, inverse), toB.place);
  return measureGapShift(b.extent, b.place, back) <= tolerance;
}
