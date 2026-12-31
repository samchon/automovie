import { upperHypot3 } from "../clearance/upperHypot3";
import { SPARE } from "../free-flight/SPARE";
import { FRAME_BLUR } from "./FRAME_BLUR";
import type { IGapCase } from "./IGapCase";
import type { ILeverGap } from "./ILeverGap";
import { sizeTimes } from "./sizeTimes";

/**
 * Bound the way from the origin of the root to a place.
 *
 * @param place Metres in the world, in the state that is read.
 * @param moved Metres by which the place can differ, or `null` where it is fixed in a link. At one second that lies at one place
 *   of the root, so the way only turns.
 * @param strays Metres by which the place goes against the root over the time.
 */
export function leverGap(
  { root, gap }: Pick<IGapCase, "root" | "gap">,
  place: ArrayLike<number>,
  moved: number | null,
  strays: number,
): ILeverGap {
  const long: number = upperHypot3(place[0]! - root[0]!, place[1]! - root[1]!, place[2]! - root[2]!);
  const arm: number = (long + strays + FRAME_BLUR * (gap.reach + long)) * (1 + SPARE);
  if (moved === null) return { arm, shift: sizeTimes(gap.turn, arm) * (1 + SPARE) };
  const shift: number = (moved + gap.place) * (1 + SPARE);
  return { arm: (arm + shift) * (1 + SPARE), shift };
}
