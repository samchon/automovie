import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";

/**
 * Read how far a flight rises above its begin.
 *
 * It rises until its speed against the weight is 0. A flight that still rises at its end is
 * read there.
 *
 * @param up Unit direction against the weight.
 */
export function readTop(
  { start, end, read }: IFlightWay,
  up: IAutoMovieVector3,
): number {
  const state: Float64Array = new Float64Array(STATE);
  const along = (at: number): number => state[at] * up.x +
    state[at +
    1] * up.y +
    state[at +
    2] * up.z;
  read(start, state);
  const from: number = along(0);
  if (along(7) <= 0) return 0;
  read(end, state);
  if (along(7) >= 0) return along(0) - from;
  let [low, high]: [number, number] = [start, end];
  for (let count: number = 0; count < HALVINGS; ++count) {
    const middle: number = (low + high) / 2;
    read(middle, state);
    if (along(7) > 0) low = middle;
    else high = middle;
  }
  read(low, state);
  return along(0) - from;
}

/** Greatest number of halvings. A double has no more digits. */
const HALVINGS: number = 60;
