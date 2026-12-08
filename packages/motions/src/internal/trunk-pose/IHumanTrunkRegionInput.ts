import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * One region read on one posture's trunk.
 */
export interface IHumanTrunkRegionInput {
  /** The body, its skeleton unchanged. */
  body: IAutoMovieMotionHumanBody;

  /** The posture; its limb goals are ignored. */
  posture: IAutoMovieMotionHumanPosture;

  /** The trunk, head or hip region read. */
  region: AutoMovieHumanoidRegion;
}
