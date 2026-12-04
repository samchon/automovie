import type {
  IAutoMovieRecoverySlabConnectivityGroup,
  IAutoMovieRecoverySlabGraph,
} from "@automovie/interface";
import {
  observeRecoverySlabGraph,
} from "../internal/section-connectivity/observeRecoverySlabGraph";
import {
  prepareRecoverySlabGraph,
} from "../internal/section-connectivity/prepareRecoverySlabGraph";

/**
 * Source observation graph for explicit continuation between adjacent plane
 * cuts.
 */
export namespace AutoMovieRecoverySlabGraph {
  /**
   * Observe which supplied boundary loops share a component in one open scalar
   * slab. The result groups original boundary ordinals and records unsupported
   * source incidence or defects. Malformed source or query data throws.
   */
  export function observe(
    input: IAutoMovieRecoverySlabGraph.IObserveInput,
  ): IAutoMovieRecoverySlabConnectivityGroup[] {
    return observeRecoverySlabGraph(input);
  }

  /**
   * Prepare one source of millimetre heights and integer face incidence for
   * repeated open slabs. Keep the source arrays unchanged while querying. By
   * default a query scans every face. An explicit candidate list must contain
   * every face with maximum height above the lower bound and minimum height
   * below the upper bound, in increasing original face order. Boundary supports
   * and optional private probes use original face IDs.
   *
   * @throws If the chart is misaligned, the bounds are unordered, or a supplied
   *   candidate or support cannot address its source face.
   */
  export function prepare(
    source: IAutoMovieRecoverySlabGraph.IPrepareSource,
  ): (
    input: Omit<
      IAutoMovieRecoverySlabGraph.IObserveInput,
      "triangles" | "canon" | "heights"
    >,
  ) => IAutoMovieRecoverySlabConnectivityGroup[] {
    return prepareRecoverySlabGraph(source);
  }
}
