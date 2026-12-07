/**
 * The yaw a foot turns in one swing of a standing turn, degrees, at the
 * turn's amplitude, degrees: 73.5 +/- 14.3 at 90, 88.6 +/- 24.4 at 135 and
 * 95.0 +/- 26.0 at 180, over 1.95, 2.75 and 3.25 steps (Khobkhun, Hollands
 * and Richards 2022, Appl Sci 12:5474, Table 1, 20 younger adults turning on
 * level ground at a self-selected speed, inertial sensors); between them
 * linear, and the nearest beyond.
 */
export const WALK_HEADING_STEP: readonly (readonly [number, number])[] = [
  [90, 73.54],
  [135, 88.55],
  [180, 95.0],
];
