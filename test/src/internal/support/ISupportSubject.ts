import type {
  IAutoMovieHumanInput,
  IAutoMoviePhysicalProfile,
} from "@automovie/interface";

/** A body whose standing is checked, with the parts it stands on. */
export interface ISupportSubject {
  /** The masses, shapes and joints that stand for the body. */
  readonly profile: IAutoMoviePhysicalProfile;

  /**
   * The segments whose shapes carry the body, by the segment that ends each leg.
   *
   * @todo Waits for the physical profile to declare the supports of a compiled
   *   model of any kind: the segment, its shapes and the chain up to the body.
   *   Then the subject is its model alone.
   */
  readonly supports: Readonly<Record<string, readonly string[]>>;

  /**
   * The model whose public stand gives the starting pose. A body without one
   * starts in the neutral pose of its profile.
   *
   * @todo Waits for `compiler.motion.author` to fit the pose of any rig over its
   *   declared supports, where `fitStanding` knows a standing person. Then every
   *   subject starts from it.
   */
  readonly stand?: IAutoMovieHumanInput;
}
