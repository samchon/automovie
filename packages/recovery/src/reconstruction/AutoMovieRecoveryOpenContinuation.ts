import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryOpenContinuation,
  IAutoMovieRecoveryOpenSlabGraph,
} from "../internal/contracts";

import {
  AutoMovieRecoveryOpenSlabGraph,
} from "../geometry/AutoMovieRecoveryOpenSlabGraph";
import {
  observeRecoveryOpenContinuation,
} from "../internal/section-connectivity/observeRecoveryOpenContinuation";

/**
 * Observes open-curve continuation for previously fitted sections.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryOpenContinuation {
  /**
   * Measures adjacent open-arc transport at saved stations.
   *
   * Use the registered source and fitting policy of the section bundle. Verify
   * source and bundle hashes before binding them; supply the same caller-attested
   * source and selection identities that the bundle recorded. Reports and
   * physical stations must align. Saved cubics remain authoritative, and
   * sidecar indices preserve pair direction and material orientation.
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
  /**
   * Prepare source-backed open-slab transport queries for continuation
   * observation.
   */
  export function prepareSlabGraph(
    source: IAutoMovieRecoveryOpenSlabGraph.ISource,
  ): IAutoMovieResult<
    (
      input: IAutoMovieRecoveryOpenSlabGraph.IQuery,
    ) => IAutoMovieResult<
      IAutoMovieRecoveryOpenSlabGraph.IResult,
      IAutoMovieRecoveryError.IAdmission,
      null
    >,
    IAutoMovieRecoveryError.IAdmission,
    null
  > {
    return AutoMovieRecoveryOpenSlabGraph.prepare(source);
  }
}
