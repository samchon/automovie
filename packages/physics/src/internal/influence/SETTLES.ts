/**
 * Share of critical damping with which a thing settles on a surface where nobody states it.
 *
 * It is a choice that a finding names. By Rao, *Mechanical Vibrations*, 6th ed., ch. 2, the logarithmic
 * decrement `δ = 2π ζ / sqrt(1 - ζ²) ≈ 1.62` leaves `exp(-δ) ≈ 0.20`, a fifth, of a swing after one cycle.
 * It has no unit, so no rescaling of length, mass or time changes it.
 */
export const SETTLES: number = 1 / 4;
