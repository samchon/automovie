import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IPrepareSupportHeldFramesHeldFrames } from "../locomotion/IPrepareSupportHeldFramesHeldFrames";
import type { IPrepareSupportHeldLegsReader } from "../locomotion/IPrepareSupportHeldLegsReader";
import type { prepareSupportHeldFrames } from "../body-kinematics/prepareSupportHeldFrames";
import type { PrepareSupportIntervalMaterial } from "../locomotion/PrepareSupportIntervalMaterial";
import type { Floor } from "./Floor";

/**
 * What the intervals of a plan share.
 */
export interface IShared {
  /**
   * The joint blend between the interval's two keys.
   */
  blend: (w: number) => IAutoMovieMotionHumanPosture;

  /**
   * The floor bound.
   */
  floor: Floor;

  /**
   * A posture whose hip the raised feet's reach limits.
   */
  lower: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture;
  bind: PrepareSupportIntervalMaterial | undefined;
  framesOf: ReturnType<typeof prepareSupportHeldFrames>;
  legsOf: (frames: readonly IPrepareSupportHeldFramesHeldFrames[]) => IPrepareSupportHeldLegsReader | null;
}
