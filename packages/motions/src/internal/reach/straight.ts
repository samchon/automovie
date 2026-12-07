import { HUMAN_ARM_PLANNED_PEAK } from "../arm-pose-planning/HUMAN_ARM_PLANNED_PEAK";

/**
 * The minimum-jerk time a daily reach takes over a straight stretch at its
 * peak speed: 1.875 times the stretch over the peak.
 */
export function straight(metres: number): number {
  return (1.875 * metres) / HUMAN_ARM_PLANNED_PEAK;
}
