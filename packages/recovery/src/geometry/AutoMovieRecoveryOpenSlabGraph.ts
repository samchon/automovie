import type {
  IAutoMovieRecoveryOpenSlabGraph,
} from "@automovie/interface";
import { prepareRecoveryOpenSlabGraph } from "../internal/section-connectivity/prepareRecoveryOpenSlabGraph";


/** Observes ordinary open-arc transport between saved cuts. */
export namespace AutoMovieRecoveryOpenSlabGraph {
  /**
   * Prepares one immutable source for open-slab incidence queries.
   *
   * Supply aligned source positions and scalar heights in millimetres with
   * idempotent canonical addresses for exact aliases. The returned query
   * borrows those arrays. Provide complete, ordered original face candidates
   * and the support of every known defect or critical event in the slab.
   * Returned ordinary pairs refer to saved arc ordinals and record reversal.
   * Winding warnings and unsupported groups have separate outputs. The
   * admission uses binary64 triangle tests and combinatorial incidence.
   */
  export function prepare(
    source: IAutoMovieRecoveryOpenSlabGraph.ISource,
  ): (
    input: IAutoMovieRecoveryOpenSlabGraph.IQuery,
  ) => IAutoMovieRecoveryOpenSlabGraph.IResult {
    return prepareRecoveryOpenSlabGraph(source);
  }
}
