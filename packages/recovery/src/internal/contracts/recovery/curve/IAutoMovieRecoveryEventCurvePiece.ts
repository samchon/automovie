import type {
  IAutoMovieRecoveryEventCurveSource,
} from "./IAutoMovieRecoveryEventCurveSource";

/** One restricted cubic with a positive width in its enclosing chart. */
export interface IAutoMovieRecoveryEventCurvePiece {
  /**
   * Positive phase interval width.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /** Original native coefficient authority. */
  source: IAutoMovieRecoveryEventCurveSource;
}
