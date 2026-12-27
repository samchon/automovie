/**
 * Share of a length within which two readings of one place agree.
 *
 * Each reading passes a matrix, its inverse and a quotient, about thirty roundings
 * of double precision.
 */
export const DEPTH_ROUNDING: number = 32 * Number.EPSILON;
