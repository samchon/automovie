import type { IRecoveryCurveSpan } from "./IRecoveryCurveSpan";

/** A source curve that is read as polynomials on demand. */
export interface IRecoveryCurveSpans {
  /** The polynomials from `a` to `b`, cut at both. */
  between: (a: number, b: number) => IRecoveryCurveSpan[];

  /**
   * Halve the interval at `t` to lower its residual; false when binary64 has no
   * parameter between its ends.
   */
  refine: (t: number) => boolean;
}
