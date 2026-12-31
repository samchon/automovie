import { SPARE } from "../free-flight/SPARE";
import type { IFrameBound } from "./IFrameBound";
import { sizeTimes } from "./sizeTimes";

/**
 * Bound how fast a place passes what a frame takes along there, at any second of a time, metres per second.
 *
 * With the place `p` and the frame at `c` that turns by `w` it is the size of `u = p' - c' - w x (p - c)`. Its rate is
 * `p'' - c'' - w' x (p - c) - w x (p' - c')`.
 *
 * @param read Its size at the begin.
 * @param place How the place goes.
 * @param water How the frame goes.
 * @param far Greatest distance between both, metres.
 * @param stream What flows over the frame there beside that: how far it differs from what it is at the begin, and its greatest speed.
 */
export function boundMeeting(
  read: number,
  place: IFrameBound,
  water: IFrameBound,
  far: number,
  length: number,
  stream: { readonly strays: number; readonly greatest: number } = STILL,
): number {
  if (length === 0) return read;
  const both: number = (place.speed + water.speed) * (1 + SPARE);
  const rate: number = (
    place.acceleration + water.acceleration + sizeTimes(water.twist, far) + sizeTimes(water.turning, both)
  ) * (1 + SPARE);
  return Math.min(
    (both + sizeTimes(water.turning, far) + stream.greatest) * (1 + SPARE),
    (read + sizeTimes(rate, length) + stream.strays) * (1 + SPARE),
  );
}

const STILL = { strays: 0, greatest: 0 } as const;
