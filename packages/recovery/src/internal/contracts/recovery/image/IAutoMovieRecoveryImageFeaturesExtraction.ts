/**
 * Callable observation of one admitted RGB8 chart as localized features and
 * gradient descriptors.
 */

export namespace IAutoMovieRecoveryImageFeaturesExtraction {
  /** The features of one picture and how many were seen on the way. */
  export interface IResult {
    /**
     * Name of the extractor. Descriptors of two extractors cannot be compared.
     */
    extractor: string;

    /**
     * Retained features in deterministic spatial-selection order, with owned
     * descriptor arrays.
     */
    points: IResultPoint[];

    /** Extrema of the detector's response before localization and orientation. */
    rawResponses: number;

    /** Localized and oriented candidates before adaptive selection. */
    validCandidates: number;

    /**
     * Selected candidate count under the feature ceiling, before descriptor
     * construction.
     */
    selectedBeforeDescriptor: number;

    /**
     * Selected candidates withheld because the picture has no slope of grey in
     * their window.
     */
    zeroDescriptors: number;
  }

  /** One element of `points` of `IResult`. */
  export interface IResultPoint {
    /** Original pixel-center position [column, row], potentially subpixel. */
    point: [number, number];

    /**
     * Size of the feature: the standard deviation, in original pixels, of the
     * Gaussian blob that answers most strongly at the same scale.
     */
    scale: number;

    /** Main direction of the slope of grey, in radians from the column axis towards the row axis. */
    orientationRadians: number;

    /** Strength of the detector's response, in the extractor's own units. */
    response: number;

    /** Owned description of the surroundings, as long as the extractor states. */
    descriptor: Float64Array;
  }
}
