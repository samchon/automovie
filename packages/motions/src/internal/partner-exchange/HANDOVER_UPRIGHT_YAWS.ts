/**
 * The turns about the world's up an upright carry is tried at, degrees,
 * nearest first (provisional: a sixth of a turn either way in steps of 15; a
 * wider set chose turns whose linear way between two instants tipped the prop
 * more).
 */
export const HANDOVER_UPRIGHT_YAWS: readonly number[] = [
  0, 15, -15, 30, -30, 45, -45, 60, -60,
];
