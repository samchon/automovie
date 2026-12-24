import type {
  IAutoMovieConstraintViolation,
  IAutoMoviePlacedContinuityStepProps,
  IAutoMoviePlacedContinuityTransformProps,
} from "@automovie/interface";

/** One source-selected obligation and its stable report identity. */
export interface IAutoMovieRenderObservePlacedSceneCheck {
  /**
   * Stable identity of the same rule and entity occurrence across frames. Use a
   * unique key per check kind in each sample.
   */
  readonly key: string;
  /** Whether this declared obligation is required for delivery. */
  readonly required: boolean;
  /** Ordered entity paths, in addition to the failed field when applicable. */
  readonly paths?: readonly string[];
  /**
   * The obligation's observations and limits: a transform, a step between two
   * output frames, or the raw clip findings of an authored track.
   */
  readonly input:
    | IAutoMoviePlacedContinuityTransformProps
    | IAutoMoviePlacedContinuityStepProps
    | IAutoMovieRenderObservePlacedSceneCheck.IResolvedViolations;
}

/** The clip findings a check reads. */
export namespace IAutoMovieRenderObservePlacedSceneCheck {
  /**
   * Violations its source owner has already measured: an authored track's raw
   * clip findings, or those of a check the production adds under its own name.
   */
  export interface IResolvedViolations {
    /** Selects the authored track admission result. */
    readonly kind: "track";
    /**
     * Name of the production's own check. Omit it for the authored track check.
     *
     * @minLength 1
     */
    readonly check?: string;
    /** Source path of the authored track, or of what the own check measured. */
    readonly path: string;
    /** Canonical raw findings prepared once by the source owner. */
    readonly violations?: readonly IAutoMovieConstraintViolation[];
  }
}
