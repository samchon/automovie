import type {
  IAutoMovieConstraintViolation,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

/*
 * The outcome of one placed obligation: measured with its violations and
 * witness, or unavailable with the coverage reason.
 */
export type IAutoMoviePlacedObligation =
  | ICheckedPlacedObligation
  | IUncoveredPlacedObligation;

/*
 * The obligation outcome variants, selected by `status`.
 */
/*
 * Measured, with its violations and witness.
 */
export interface ICheckedPlacedObligation {
  readonly success: true;
  readonly violations: readonly IAutoMovieConstraintViolation[];
  readonly witness: IAutoMovieInspectionDiagnostics.IWitness;
}

/*
 * Unavailable, with the coverage reason.
 */
export interface IUncoveredPlacedObligation {
  readonly success: false;
  readonly type: "unsupported" | "excluded";
  readonly reason: string;
}
