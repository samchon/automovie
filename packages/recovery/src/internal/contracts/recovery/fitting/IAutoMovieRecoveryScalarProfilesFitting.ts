import type {
  IAutoMovieRecoveryError,
} from "../../errors/IAutoMovieRecoveryError";

/**
 * Callable fitting of co-charted physical scalar observations into cubic span
 * controls.
 */

export namespace IAutoMovieRecoveryScalarProfilesFitting {
  /**
   * Input `samples` of the operation: Fit every value column on the same
   * clamped uniform cubic spline design.
   */
  export type ISamples = readonly ISamplesItem[];

  /**
   * Result of the operation: Fit every value column on the same clamped uniform
   * cubic spline design.
   */
  export interface IResult {
    /** Fitted cubic spans in ascending physical Y order. */
    spans: IResultSpan[];

    /** Smallest-to-largest magnitude of the spline QR diagonal. */
    rankRatio: number;

    /** Settings that had no meaning, each with the value assumed for it. Absent when all had one. */
    findings?: readonly IAutoMovieRecoveryError.IAdmission[];
  }

  /** One element of `ISamples`. */
  export interface ISamplesItem {
    /** Registered physical Y station in millimetres. */
    yMm: number;
    /**
     * Finite scalar observation values in the caller's field order and
     * millimetres.
     */
    values: readonly number[];
  }

  /** One element of `spans` of `IResult`. */
  export interface IResultSpan {
    /** Lower and upper span endpoints in metres. */
    interval: [number, number];

    /** Four Bernstein controls in metres for each field, in input field order. */
    profiles: [number, number, number, number][];
  }
}
