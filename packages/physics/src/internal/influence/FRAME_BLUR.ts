/**
 * Error of a frame that is read, as a share of the lengths or the speeds that are added up for it, dimensionless.
 *
 * To carry a frame in another one or to place it by a rule rounds each number at most 64 times, each time by at
 * most `EPSILON / 2` of these. The share covers 32 frames within each other.
 */
export const FRAME_BLUR: number = 1024 * Number.EPSILON;
