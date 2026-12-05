/**
 * Roundoff for frame transforms, their support-plane witnesses, and their
 * pairwise differences. It scales with the deck and pelvis coordinates.
 */
export const PREPARE_MOUNT_SEAT_DATA_FRAME_ROUNDOFF: number = 64 * Number.EPSILON;
