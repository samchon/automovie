/**
 * Rounding slack of a coordinate over the step, in steps: what the quotient of up to
 * two million steps loses in double precision.
 */
export const QUOTIENT_SLACK: number = 1e-9;
