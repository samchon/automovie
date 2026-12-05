/**
 * A minimum-jerk unit's peak speed over its mean speed, `30/16`: the profile
 * `30 u^2 (1 - u)^2` at its middle (Flash and Hogan 1985), so a unit of a
 * path at a peak speed lasts this times the path over the speed.
 */
export const HUMAN_SWORD_TIMING_UNIT: number = 1.875;
