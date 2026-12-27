import type {
  IAutoMovieMeshCriticalVertex,
} from "../geometry/IAutoMovieMeshCriticalVertex";

/** Callable preparation of physical observation brackets for original PL events. */

export namespace IAutoMovieRecoveryCriticalBracketsPreparation {
  /**
   * Result of the operation: Bracket each observed event within its neighboring
   * signed source levels.
   */
  export interface IResult {
    /**
     * Original source vertices whose faces form no closed fan, or with no
     * height next to them.
     */
    unsupportedVertices: Set<number>;

    /**
     * Physically measured before and after brackets for events with an admitted
     * offset.
     */
    bracketed: IResultBracketedItem[];
  }

  /** One element of `bracketed` of `IResult`. */
  export interface IResultBracketedItem {
    /** Original observed critical vertex and its link witnesses. */
    event: IAutoMovieMeshCriticalVertex[][number];

    /** Lower signed bracket coordinate in millimetres. */
    before: number;

    /** Upper signed bracket coordinate in millimetres. */
    after: number;
  }
}
