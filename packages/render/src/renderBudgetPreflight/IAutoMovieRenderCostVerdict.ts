import type { IAutoMovieRenderCost } from "./IAutoMovieRenderCost";
import type { IAutoMovieRenderCostLimit } from "./IAutoMovieRenderCostLimit";

/** What the measured pictures say about one cost. */
export interface IAutoMovieRenderCostVerdict {
  /** Name of the cost. */
  readonly cost: string;

  /** Unit of the cost. */
  readonly unit: string;

  /** The limit it was judged by, or null when nobody stated one. */
  readonly limit: IAutoMovieRenderCostLimit | null;

  /**
   * The smallest value that the limit's share of the pictures does not exceed,
   * or null when a picture has no value.
   */
  readonly value: number | null;

  /** A cost without a value is never inside. */
  readonly verdict: "inside" | "over" | "not measured" | "without a limit";

  /**
   * Owners in the picture that has the value, in falling order, until they
   * explain four fifths of it. Empty unless the cost is over.
   */
  readonly owners: readonly IAutoMovieRenderCost.IOwner[];
}
