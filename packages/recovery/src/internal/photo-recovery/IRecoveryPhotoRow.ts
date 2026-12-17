/** One scalar row after joint whitening and frozen robust weighting. */
export interface IRecoveryPhotoRow {
  /** Only a two-sided measurement contributes evidence. */
  readonly source: "measurement" | "bound" | "prior" | "damping";

  /** Response to the physical target increment under test. */
  readonly target: number;

  /** Derivatives in the same coordinate units as the nuisance radii. */
  readonly nuisance: readonly number[];
}
