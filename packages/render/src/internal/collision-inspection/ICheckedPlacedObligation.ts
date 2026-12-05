import type {
  IAutoMovieConstraintViolation,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

/*
 * The obligation outcome variants, selected by `status`.
 */
/**
 * Measured, with its violations and witness.
 */
export interface ICheckedPlacedObligation {
  readonly success: true;
  readonly violations: readonly IAutoMovieConstraintViolation[];
  readonly witness: IAutoMovieInspectionDiagnostics.IWitness;
}
