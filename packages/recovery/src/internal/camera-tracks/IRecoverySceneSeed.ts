import type { IAutoMovieRecoveryCameraPairEstimate } from "../contracts";

/** A view pair from which a scene can start, with its measured relative pose. */
export interface IRecoverySceneSeed {
  /** The reference view, then the view at the unit baseline. */
  readonly views: readonly [number, number];

  readonly estimate: IAutoMovieRecoveryCameraPairEstimate;
}
