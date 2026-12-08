/**
 * Relative roundoff of rigid-frame transforms, their projections and their
 * pairwise differences in mount material. Scale it by the largest coordinate
 * magnitude involved, never below 1.
 */
export const MOUNT_FRAME_ROUNDOFF: number = 64 * Number.EPSILON;
