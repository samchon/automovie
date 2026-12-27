import type {
  IAutoMovieRecoverySlabObservation,
} from "../observation/IAutoMovieRecoverySlabObservation";
import type { IAutoMovieRecoverySections } from "./IAutoMovieRecoverySections";
import type {
  IAutoMovieRecoverySourceLineage,
} from "./IAutoMovieRecoverySourceLineage";

/**
 * Raw saved-cut binding evidence and source slab observations.
 *
 * The saved cuts are bound by their raw addresses and by whether each contour
 * is closed. Curve coefficients are not read. The caller answers for the
 * identity and the registration of the source.
 */
export interface IAutoMovieRecoverySlabs {
  /** Caller label for this source-slab observation collection. */
  name: string;

  /** Caller-attested identity of the registered source. */
  sourceIdentity: string;

  /** Caller-attested identity of the original source selection or ordinal space. */
  sourceSelectionIdentity: string;

  /** Original section direction submitted by the caller. */
  axis: IAutoMovieRecoverySections["axis"];

  /**
   * Original direction whose projected component supplies the section frame V
   * axis.
   */
  reference: IAutoMovieRecoverySections["reference"];

  /** Common registered zero-origin physical frame of the admitted cuts. */
  frame: IAutoMovieRecoverySections["frame"];

  /**
   * Bound saved sections in request order, each carrying independent source
   * lineage and raw contour facts.
   */
  sections: Array<IAutoMovieRecoverySlabs.ISection>;

  /**
   * Source slab observations keyed by the requested increasing physical cut
   * pairs.
   */
  slabs: IAutoMovieRecoverySlabObservation[];
}

/** Named shapes of `IAutoMovieRecoverySlabs`. */
export namespace IAutoMovieRecoverySlabs {
  /** The `rawContours` of `sections` of `IAutoMovieRecoverySlabs`. */
  export interface ISectionRawContour {
    /** Original ordinal of the contour in the repeated exact cut. */
    contourIndex: number;

    /** Whether the repeated raw cut is closed. */
    closed: boolean;

    /** Number of raw cut points in this contour. */
    observationCount: number;

    /**
     * Whether saved publication supported a closure comparison. A saved fit
     * failure provides no closure evidence.
     */
    savedClosureCompared: boolean;
  }

  /** The `sections` of `IAutoMovieRecoverySlabs`. */
  export interface ISection {
    /** Physical millimetre station at which the saved section was recut. */
    coordinateMm: number;

    /** Caller-attested identity of the matched section observation artifact. */
    observationIdentity: string;

    /** Rebound raw-cut lineage and a copy of each saved publication state. */
    sourceLineage: IAutoMovieRecoverySourceLineage[];

    /** Freshly recut contour observations in original contour order. */
    rawContours: Array<IAutoMovieRecoverySlabs.ISectionRawContour>;
  }
}
