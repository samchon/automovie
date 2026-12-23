/** Bytes of the numbers in the matrices that one model of a joint fit keeps. */
export interface IRecoveryMapStorage {
  /** Derivatives and residuals of all observations. */
  readonly design: number;

  /** Rows left for the cameras and the triangle of each landmark. */
  readonly elimination: number;

  /** Factors of the design of the cameras alone. */
  readonly factor: number;

  /** All of them. */
  readonly total: number;
}
