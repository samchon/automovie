import type { IAutoMovieEllipticLoft } from "@automovie/interface";

import type {
  IAutoMovieRecoveryError,
} from "../../errors/IAutoMovieRecoveryError";

/** Fit the four scalar profiles of an aligned elliptical section family. */

export namespace IAutoMovieRecoveryImageProfilesFitting {
  /**
   * Input `samples` of the operation: Fit a shared cubic spline to the supplied
   * millimetre samples.
   */
  export type ISamples = readonly ISamplesItem[];

  /**
   * Result of the operation: Fit a shared cubic spline to the supplied
   * millimetre samples.
   */
  export interface IResult {
    /** Fitted vertical intervals and cubic elliptic profiles, in metres. */
    loft: IAutoMovieEllipticLoft;
    /** Minimum divided by maximum absolute original-design QR diagonal. */
    rankRatio: number;
    /** Settings that had no meaning, each with the value assumed for it. Absent when all had one. */
    findings?: readonly IAutoMovieRecoveryError.IAdmission[];
  }

  /** One element of `ISamples`. */
  export interface ISamplesItem {
    /** Finite physical Y in the admitted fit interval, in millimetres. */
    yMm: number;
    /** Radius X, radius Z, center X and center Z, in millimetres. */
    values: [number, number, number, number];
  }
}
