/** Substep-scoped reusable scratch buffers for {@link pullThread}. */
export interface IThreadScratch {
  lags: Float64Array;
  gives: Float64Array;
  ways: Float64Array;
  whole: Float64Array;
  beside: Float64Array;
  right: Float64Array;
  rim: Float64Array;
  pivots: Float64Array;
  pulls: Float64Array;
}
