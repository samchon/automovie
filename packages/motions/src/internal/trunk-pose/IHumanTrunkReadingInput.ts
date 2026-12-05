import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * What a trunk reading solves once for one unchanged posture.
 */
export interface IHumanTrunkReadingInput {
  /**
   * The body owning the regions and the canonical rig.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The posture; its limb goals are ignored.
   */
  posture: IAutoMovieMotionHumanPosture;

  /**
   * The trunk, head or hip regions the reading answers.
   */
  regions: readonly AutoMovieHumanoidRegion[];

  /**
   * Whether rays are cast against the reading, which then also places the
   * midline colliders.
   */
  casts: boolean;
}
