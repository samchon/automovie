/**
 * Relative margin that covers the roundings of one travel bound, dimensionless.
 *
 * Each bound that uses it rounds to nearest at most 16 times, each time by at most `EPSILON / 2` of the sum of
 * the magnitudes that enter it. The margin is twice that, so it also covers its own evaluation.
 */
export const SPARE: number = 16 * Number.EPSILON;
