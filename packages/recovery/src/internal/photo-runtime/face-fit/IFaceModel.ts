import type { IFaceCoefficients } from "./IFaceCoefficients";

/**
 * A trained correction together with the names of what it reads and corrects.
 *
 * Every row and column is matched by these names. The names and their number
 * come from the coefficient document, so a model with other inputs or other
 * fields needs no other program.
 */
export interface IFaceModel extends IFaceCoefficients {
  /** Chords in the column order of the coefficients. */
  readonly inputs: readonly string[];
  /** Corrected fields in the row order of the coefficients. */
  readonly axes: readonly string[];
}
