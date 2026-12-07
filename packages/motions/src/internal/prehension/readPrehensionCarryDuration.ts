import { PREHENSION_CARRY_PEAK } from "./PREHENSION_CARRY_PEAK";
import { prepareHumanTimingAimed } from "../authored-motion-timing/prepareHumanTimingAimed";

/**
 * The time of a direct transport with an object in the hand, seconds: the
 * reach time, lengthened until the minimum-jerk peak speed (1.875 times the
 * mean) stays at or under PREHENSION_CARRY_PEAK.
 * Parameter distance: Wrist travel, metres.
 * Returns: Seconds.
 */
export function readPrehensionCarryDuration(distance: number): number {
  return Math.max(
    prepareHumanTimingAimed(0)(distance),
    (1.875 * distance) / PREHENSION_CARRY_PEAK,
  );
}
