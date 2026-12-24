/** A whitened scalar derivative with both length columns still independent. */
export interface IRecoveryPhotoRatioRow {
  /** Only two-sided measurements carry evidence. */
  readonly source: "measurement" | "bound" | "prior" | "damping";

  /** Change per unit of numerator length. */
  readonly numerator: number;

  /** Change per unit of reference length. */
  readonly reference: number;

  /** Other shape, camera and pose derivatives in the supplied nuisance order. */
  readonly nuisance: readonly number[];
}
