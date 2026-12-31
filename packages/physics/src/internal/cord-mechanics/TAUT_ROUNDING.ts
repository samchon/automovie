/**
 * Relative allowance for rounding the separation of transformed anchors, 1 nm
 * per metre. A cord with the slack `s` stays within the ellipse about its anchors
 * whose half width is `√(s / 2)` of their separation, so ignoring this one moves
 * the cord sideways by at most 0.0023% of the separation.
 */
export const TAUT_ROUNDING: number = 1e-9;
