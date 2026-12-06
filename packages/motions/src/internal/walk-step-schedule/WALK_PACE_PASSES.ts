/**
 * The most passes of the period's fixed point: at a contraction of a quarter
 * or less each, 64 passes leave 2^-128 of the first error.
 */
export const WALK_PACE_PASSES: number = 64;
