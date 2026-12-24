import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryOpenContinuation,
  IAutoMovieResult,
} from "@automovie/interface";

import { observeRecoveryOpenContinuation } from "../internal/section-connectivity/observeRecoveryOpenContinuation";

/** Observes open-curve continuation for previously fitted sections. */
export namespace AutoMovieRecoveryOpenContinuation {
  /**
   * Measures adjacent open-arc transport at saved stations.
   *
   * Use the registered source and fitting policy of the section bundle. Verify
   * source and bundle hashes before binding them. Reports and physical stations
   * must align. Saved cubics remain authoritative, and sidecar indices preserve
   * pair direction and material orientation.
   */
  export function observe(
    input: IAutoMovieRecoveryInput,
    bundle: IAutoMovieRecoveryMeshSections,
    progress?: (completed: number, total: number) => void,
  ): IAutoMovieResult<
    IAutoMovieRecoveryOpenContinuation,
    IAutoMovieRecoveryError.IAdmission,
    IAutoMovieRecoveryOpenContinuation | null
  > {
    return observeRecoveryOpenContinuation(input, bundle, progress);
  }
}
