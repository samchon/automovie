import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

/*
 * Lookups over an immutable sorted list of action seconds. The searches are the
 * engine's (`AutoMovieEngineKeyframeSearch`); a law reads them there, and these
 * names remain for the performance's own callers.
 */
export namespace PreparedHumanIntervals {
  /*
   * A closed interval on the action clock.
   */
  export type IInterval = AutoMovieEngineKeyframeSearch.IInterval;

  /*
   * The first sorted key at or after the second; the key count if every key
   * precedes it.
   */
  export const lowerBound: typeof AutoMovieEngineKeyframeSearch.firstAtOrAfter =
    AutoMovieEngineKeyframeSearch.firstAtOrAfter;

  /*
   * The first sorted key strictly after the second.
   */
  export const upperBound: typeof AutoMovieEngineKeyframeSearch.firstAfter =
    AutoMovieEngineKeyframeSearch.firstAfter;

  /*
   * A reader of the lowest-index closed interval that contains a second.
   */
  export const first: typeof AutoMovieEngineKeyframeSearch.firstContaining =
    AutoMovieEngineKeyframeSearch.firstContaining;
}
