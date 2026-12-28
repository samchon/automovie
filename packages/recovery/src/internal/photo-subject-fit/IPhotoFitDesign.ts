import type { IRecoveryLeastSquaresModel } from "../least-squares/IRecoveryLeastSquaresModel";

/** Linearized problem whose undetermined directions are found and left alone. */
export interface IPhotoFitDesign extends IRecoveryLeastSquaresModel<number[]> {
  /** Views with a free coordinate that gave no finite difference on either side. */
  readonly unresolvedCameras: readonly number[];

  /** Unknowns held at a limit that the slope pushes against. */
  readonly held: readonly boolean[];

  /** Length of every column, zero for an unknown that nothing depends on. */
  readonly scales: readonly number[];

  /** Orthonormal directions of the scaled unknowns with their singular values, zero where undetermined. */
  readonly directions: readonly { readonly vector: readonly number[]; readonly singular: number }[];

  /** Rows before the prior, scaled like the directions. */
  readonly observed: readonly (readonly number[])[];
}
