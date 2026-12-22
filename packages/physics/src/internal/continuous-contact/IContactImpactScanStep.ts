import type { IAutoMovieCompilerUndecided } from "@automovie/interface";

import type { IContactImpactHit } from "./IContactImpactHit";
import type { IContactImpactScanState } from "./IContactImpactScanState";

/**
 * What one call found and the state after it.
 */
export interface IContactImpactScanStep {
  /**
   * The state after the call.
   */
  state: IContactImpactScanState;

  /**
   * The contact it found, if any.
   */
  hit: IContactImpactHit | undefined;

  /**
   * Undecided verdict emitted when conservative advancement exhausts its read
   * cap or a scanned body lacks a certifying speed bound.
   */
  readonly undecided?: IAutoMovieCompilerUndecided;
}
