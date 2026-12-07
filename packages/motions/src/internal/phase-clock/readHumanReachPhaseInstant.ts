import { MOTION_CLOCK_START } from "./MOTION_CLOCK_START";
import { MOTION_CLOCK_END } from "./MOTION_CLOCK_END";

/**
 * Each reach instant's name on the clock's phrase: the approach is its
 * attack, the contact its stroke and the release its retraction, whose
 * `relax` falls at `strokeEnd` with no hold after the contact's.
 */
export function readHumanReachPhaseInstant(instant: string): string {
  switch (instant) {
    case "start":
      return MOTION_CLOCK_START;
    case "approach":
      return "strokeStart";
    case "contact":
      return "stroke";
    case "release":
      return "strokeEnd";
    case "end":
      return MOTION_CLOCK_END;
    default:
      return instant;
  }
}
