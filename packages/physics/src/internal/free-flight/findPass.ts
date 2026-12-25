import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IFlightPass } from "./IFlightPass";
import { PICTURE } from "./PICTURE";

/** Steps from the line between two pictures to the nearest second. */
const STEPS: number = 2;

/**
 * Find where a moving place is nearest to a wanted one.
 *
 * Both are read at each picture. Between two of them the nearest second is that of the straight line, and is
 * then corrected by the speed there.
 *
 * @param read Write place and speed of what moves, six numbers.
 * @param near Metres that count as met.
 * @returns The first pass that counts as met after it was away, and the nearest one of all.
 */
export function findPass(
  read: (second: number, out: Float64Array) => void,
  wanted: IAutoMovieStagedCurve,
  from: number,
  to: number,
  near: number,
): { readonly first: IFlightPass | null; readonly nearest: IFlightPass } {
  const own: Float64Array = new Float64Array(6);
  const [place, pace]: [Float64Array, Float64Array] = [
    new Float64Array(3),
    new Float64Array(3),
  ];
  const measure = (second: number): IPassing => {
    read(second, own);
    Cubic.readStagedCurve(wanted, second, "left", place, pace);
    const offset: IFlightPass["offset"] = [
      own[0] - place[0],
      own[1] - place[1],
      own[2] - place[2],
    ];
    return {
      second,
      offset,
      distance: Math.sqrt(dot(offset, offset)),
      speed: [own[3] - pace[0], own[4] - pace[1], own[5] - pace[2]],
    };
  };
  const count: number = Math.max(1, Math.ceil((to - from) / PICTURE));
  let before: IPassing = measure(from);
  let nearest: IPassing = before;
  let first: IPassing | null = null;
  let [away, open]: [boolean, boolean] = [before.distance > near, true];
  for (let step: number = 1; step <= count && to > from; ++step) {
    const next: IPassing = measure(
      step === count ? to : from + ((to - from) * step) / count,
    );
    const way: readonly number[] = next.offset.map(
      (one, axis) => one - before.offset[axis],
    );
    const square: number = dot(way, way);
    const clamp = (second: number): number => Math.min(
      next.second,
      Math.max(before.second, second),
    );
    let best: IPassing = before.distance <= next.distance ? before : next;
    let second: number = square === 0
      ? best.second
      : before.second - ((next.second - before.second) * dot(before.offset, way)) / square;
    for (let round: number = 0; round <= STEPS; ++round) {
      const now: IPassing = measure(clamp(second));
      if (now.distance < best.distance) best = now;
      const pace: number = dot(now.speed, now.speed);
      if (pace === 0) break;
      second = now.second - dot(now.offset, now.speed) / pace;
    }
    if (best.distance < nearest.distance) nearest = best;
    if (open && away && best.distance <= near && (!first || best.distance < first.distance))
      first = best;
    else if (first) open = false;
    away ||= next.distance > near;
    before = next;
  }
  return { first, nearest };
}

/** A pass with the speed of one place against the other. */
interface IPassing extends IFlightPass {
  readonly speed: readonly number[];
}

function dot(a: readonly number[], b: readonly number[]): number {
  return a.reduce((sum, one, axis) => sum + one * b[axis], 0);
}
