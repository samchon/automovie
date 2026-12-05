import { WALK_FOOT_STANCE_WALKING_SWING } from "./WALK_FOOT_STANCE_WALKING_SWING";

/**
 * The stance a raised gait's closing stance takes its rockers' shares of: it
 * lands as a walking foot does (`walkFootStance`), so its heel rocker is a
 * walking stance's at the gait's step period, two periods less a walking
 * swing (`WALKING_SWING`). A run's own stance, a quarter to two fifths of its
 * stride, would roll the heel flat in under two hundredths of a second, a
 * slap within one film frame.
 * Parameter period: The gait's step period, seconds.
 * Returns: Seconds.
 */
export function walkFootStanceLanding(period: number): number {
  return (2 - WALK_FOOT_STANCE_WALKING_SWING) * period;
}
