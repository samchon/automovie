import type {
  IAutoMovieConstraintViolation,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

/*
 * The outcome of one placed obligation: measured with its violations and
 * witness, or unavailable with the coverage reason.
 */
export type IAutoMoviePlacedObligation =
  | IAutoMoviePlacedObligation.IChecked
  | IAutoMoviePlacedObligation.IUncovered;

/*
 * The obligation outcome variants, selected by `status`.
 */
export namespace IAutoMoviePlacedObligation {
  /*
   * Measured, with its violations and witness.
   */
  export interface IChecked {
    readonly success: true;
    readonly violations: readonly IAutoMovieConstraintViolation[];
    readonly witness: IAutoMovieInspectionDiagnostics.IWitness;
  }

  /*
   * Unavailable, with the coverage reason.
   */
  export interface IUncovered {
    readonly success: false;
    readonly type: "unsupported" | "excluded";
    readonly reason: string;
  }
}
