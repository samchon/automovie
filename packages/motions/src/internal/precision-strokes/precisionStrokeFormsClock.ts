import type { IAutoMovieMotionClock } from "@automovie/interface";
import { motionClockPhrase } from "../staged-motion/partner-sequences/motionClockPhrase";
import { PRECISION_STROKE_FORMS_TEMPO } from "./PRECISION_STROKE_FORMS_TEMPO";

/**
 * A precision stroke's phrase on its clock.
 *
 * The phrase is the preparation (the backswing), the attack to the contact
 * (the forward swing), the follow-through and the return. The backswing and
 * the forward swing split the time to the contact by the tempo; the
 * follow-through and the return are provisional shares of that time.
 *
 * @param impact Seconds from the stroke's start to its contact; positive.
 * @param tempo The backswing's time over the forward swing's; `TEMPO` when
 *   absent.
 * @returns The clock, whose `stroke` is the contact.
 */
export function precisionStrokeFormsClock(
  impact: number,
  tempo: number = PRECISION_STROKE_FORMS_TEMPO,
): IAutoMovieMotionClock {
  return motionClockPhrase({
    prepare: (tempo / (1 + tempo)) * impact,
    attack: impact / (1 + tempo),
    follow: 0.36 * impact,
    retract: 0.5 * impact,
  });
}
