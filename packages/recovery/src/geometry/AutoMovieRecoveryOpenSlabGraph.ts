import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryOpenSlabGraph,
} from "../internal/contracts";

import { prepareRecoveryOpenSlabGraph } from "../internal/section-connectivity/prepareRecoveryOpenSlabGraph";

/**
 * Observes ordinary open-arc transport between saved cuts.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryOpenSlabGraph {
  /**
   * Prepares open-slab incidence queries over borrowed millimetre arrays.
   *
   * Keep source arrays aligned and unchanged. Exact aliases require idempotent
   * addresses. Supply complete ordered face candidates and supports for all
   * known defects or critical events. Ordinary pairs retain saved arc ordinals
   * and reversal.
   */
  export function prepare(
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
    return prepareRecoveryOpenSlabGraph(source);
  }
}
