import { upperHypot3 } from "../clearance/upperHypot3";
import { SPARE } from "../free-flight/SPARE";
import type { IMovedFrame } from "./IMovedFrame";
import type { IWayGap } from "./IWayGap";
import { sizeTimes } from "./sizeTimes";

/**
 * Bound how far the way from a frame to a place can differ between two near states over a time, as that frame sees it.
 *
 * It changes as both ends do, and by its length times what the axes turn.
 *
 * @param place Metres in the world at the begin, in the state that is read.
 * @param moved Metres by which that place differs.
 * @param speed Greatest speed of the place, metres per second.
 * @param length Seconds of the time.
 */
export function wayGap(
  { frame, moved: seat, goes }: IMovedFrame,
  place: readonly [number, number, number],
  moved: number,
  speed: number,
  length: number,
): IWayGap {
  const went: number = sizeTimes(speed + goes.speed, length) * (1 + SPARE);
  const far: number = (upperHypot3(place[0] - frame[0]!, place[1] - frame[1]!, place[2] - frame[2]!) + went) * (1 + SPARE);
  const turns: number = Math.min(2, sizeTimes(goes.turning, length) * (1 + SPARE));
  return {
    far,
    shift: (moved + seat.place + sizeTimes(seat.turn, far)) * (1 + SPARE),
    slides: (went + sizeTimes(turns, far)) * (1 + SPARE),
  };
}
