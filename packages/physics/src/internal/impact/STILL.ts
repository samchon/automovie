/**
 * Share of the terms of a speed below which it is what rounding left of 0. Sixty
 * joints and 32 touches lose about 10 of the 52 bits. It is no tolerance of motion, and
 * holds for all sizes because it is a share.
 */
export const STILL: number = 1 / 1_073_741_824;
