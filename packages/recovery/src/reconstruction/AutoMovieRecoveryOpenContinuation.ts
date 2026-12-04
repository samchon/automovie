import type {
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryOpenContinuation,
  IAutoMovieRecoveryOpenSlabGraph,
} from "@automovie/interface";
import {
  AutoMovieRecoveryOpenSlabGraph,
} from "../geometry/AutoMovieRecoveryOpenSlabGraph";
import {
  observeRecoveryOpenContinuation,
} from "../internal/section-connectivity/observeRecoveryOpenContinuation";

/** Observes open-curve continuation for previously fitted sections. */
export namespace AutoMovieRecoveryOpenContinuation {
  /**
   * Measures adjacent open-arc transport at the saved stations.
   *
   * Supply the same registered source and fitting policy as the section bundle.
   * The command caller binds the source bytes and original bundle hash. Reports
   * and physical stations must align. Saved cubic coefficients remain the
   * authority for open curves. The sidecar records pair direction, unqualified
   * groups and material orientation by saved indices.
   */
  export function observe(
    input: IAutoMovieRecoveryInput,
    bundle: IAutoMovieRecoveryMeshSections,
    progress?: (completed: number, total: number) => void,
  ): IAutoMovieRecoveryOpenContinuation {
    return observeRecoveryOpenContinuation(input, bundle, progress);
  }
  /**
   * Prepare source-backed open-slab transport queries for continuation
   * observation.
   */
  export function prepareSlabGraph(
    source: IAutoMovieRecoveryOpenSlabGraph.ISource,
  ): (
    input: IAutoMovieRecoveryOpenSlabGraph.IQuery,
  ) => IAutoMovieRecoveryOpenSlabGraph.IResult {
    return AutoMovieRecoveryOpenSlabGraph.prepare(source);
  }
}
