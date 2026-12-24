import type {
  IAutoMovieLandmarkSet,
  IAutoMovieSemanticMask,
} from "@automovie/interface";

/** What the page has reported of one pass so far. */
export interface IControlChannelReport {
  /**
   * The mask palette the pass's first frame reported, null for colours by name,
   * undefined for a pass that reports none.
   */
  mask: IAutoMovieSemanticMask | null | undefined;

  /** The subject's landmark set the pass drew, undefined without one. */
  landmarkSet: IAutoMovieLandmarkSet | undefined;

  /** Paths of the bodies the pass had no picture of. */
  undrawn: ReadonlySet<string>;
}
