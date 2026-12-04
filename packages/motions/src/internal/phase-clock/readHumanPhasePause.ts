import type { AutoMovieMotionHumanTimingPause } from "@automovie/interface";
import { HUMAN_TIMING_PAUSES } from "../authored-motion-timing/HUMAN_TIMING_PAUSES";

/**
 * The seconds of a named pause (`AutoMovieMotionHumanTimingPause`), the
 * length a screenplay names for a hold or a short phase: `none` no time,
 * `brief` an interrupt's smooth blend, `beat` one swing of a wave, `long` a
 * held pose. Use it as a still phase's `length` in `sequence`. Skill and seed
 * change nothing. No refusal.
 *
 * @param name The pause's name.
 * @returns Its seconds.
 */
export function readHumanPhasePause(name: AutoMovieMotionHumanTimingPause): number {
  switch (name) {
    case "none":
      return HUMAN_TIMING_PAUSES.none;
    case "brief":
      return HUMAN_TIMING_PAUSES.brief;
    case "beat":
      return HUMAN_TIMING_PAUSES.beat;
    case "long":
      return HUMAN_TIMING_PAUSES.long;
  }
}
