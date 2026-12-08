import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { type IWalkReachStance } from "../locomotion/IWalkReachStance";

/**
 * The pelvis settled against the stances.
 */
export interface IWalkReachGround {
  /**
   * The heading, degrees.
   */
  yaw: number;

  /**
   * The lowered root, world metres.
   */
  root: IAutoMovieVector3;

  /**
   * The hip joints under that root, world metres.
   */
  hips: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /**
   * Each foot's stance as reached, its contact point and its pitch
   * (`walkReachStance`). A foot that bears nothing is placed as it is read, so
   * its one reader of the moment passes the stance on.
   */
  stances: Record<AutoMovieHumanSide, () => IWalkReachStance>;

  /**
   * The pelvis's world rotation, where the caller tilts it from upright under
   * its heading (a trunk tipped about the hips,
   * `HumanTrunkPose.pivot`), the hip joints then the tilted ones;
   * upright when absent.
   */
  pelvis?: IAutoMovieQuaternion;
}
