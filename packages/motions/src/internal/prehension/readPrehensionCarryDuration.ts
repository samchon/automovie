import { prepareHumanTimingAimed } from "../authored-motion-timing/prepareHumanTimingAimed";

/**
 * Peak wrist speed while an object is carried in the hand, metres per second;
 * provisional. McIntosh's fit times a fast unloaded reach, and no absolute
 * transport time of a giver's loaded arm was located (Kopnarski 2023 reviews
 * none), so the loaded transports are capped at a moderate peak instead.
 */
const CARRY_PEAK: number = 1.0;

/**
 * The time of a direct transport with an object in the hand, seconds: the
 * reach time, lengthened until the minimum-jerk peak speed (1.875 times the
 * mean) stays at or under CARRY_PEAK.
 * Parameter distance: Wrist travel, metres.
 * Returns: Seconds.
 */
export function readPrehensionCarryDuration(distance: number): number {
  return Math.max(
    prepareHumanTimingAimed(0)(distance),
    (1.875 * distance) / CARRY_PEAK,
  );
}
