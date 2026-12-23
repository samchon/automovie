/** One octave of a scale space: a picture at one sampling and six blurs. */
export interface IRecoveryImageOctave {
  readonly width: number;
  readonly height: number;
  /** Pixels of the original picture between two samples. */
  readonly spacing: number;
  /**
   * Row-major grey values. Layer `k` has a blur of `1.6 * 2^(k / 3)` samples of
   * this octave.
   */
  readonly layers: readonly Float32Array[];
}
