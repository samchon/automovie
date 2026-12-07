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
   * Prepares millimetre heights for repeated open-slab queries.
   *
   * Keep source arrays unchanged. If provided, list every intersecting face in
   * source order. A face intersects when its maximum exceeds the lower bound
   * and its minimum is below the upper bound. Boundary supports use source IDs.
   *
   * @throws On misaligned charts, unordered bounds or invalid face addresses.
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
