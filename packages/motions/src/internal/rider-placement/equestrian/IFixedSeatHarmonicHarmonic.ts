/*
 * The harmonic's coefficients and the least of two.
 */
/**
 * `A + B cos t + C sin t`.
 */
export interface IFixedSeatHarmonicHarmonic {
  /**
   * `A`.
   */
  constant: number;
  /**
   * `B`.
   */
  cosine: number;
  /**
   * `C`.
   */
  sine: number;
}
