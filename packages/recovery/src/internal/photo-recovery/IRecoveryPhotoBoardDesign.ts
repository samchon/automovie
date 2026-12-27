import type { IRecoveryDesignBlocks } from "../least-squares/IRecoveryDesignBlocks";

/** Linearized robust objective at one trial calibration. */
export interface IRecoveryPhotoBoardDesign {
  /** Addresses of the six pose entries after the common lens entries. */
  readonly blocks: IRecoveryDesignBlocks;

  /** Weighted pixel Jacobian per residual coordinate, without other boards' zeros. */
  readonly rows: readonly (readonly number[])[];

  /** Negative weighted residuals. */
  readonly right: readonly number[];
}
