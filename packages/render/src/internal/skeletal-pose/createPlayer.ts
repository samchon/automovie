import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieMotion,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IPlayer } from "./IPlayer";
import { prepareDeferredMotionSampler } from "./prepareDeferredMotionSampler";
import { prepareRebindableApplyPose } from "./prepareRebindableApplyPose";

/**
 * Bind a clip to a built model and its rig, preparing the sampler, expression
 * joints, gaze, ROM clamp and pose writer once.
 *
 * The clamp is prepared only when `clampToRom` is true. Without `restFrames`,
 * sampled joint angles are raw rig-space; with them, they are read as clinical
 * and mapped into the rig's rest-relative space.
 */
export function createPlayer(
  target: IAutoMovieRenderModelObject,
  skeleton: IAutoMovieSkeleton,
  motion: IAutoMovieMotion,
  jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> | undefined,
  clampToRom: boolean,
  restFrames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>> | undefined,
): IPlayer {
  return {
    target,
    sampleMotion: prepareDeferredMotionSampler(motion),
    play: prepareRebindableApplyPose(target, skeleton, jointAxes, restFrames, {
      clampToRom,
      ...(target.expressionJoints && { expressionJoints: target.expressionJoints }),
      ...(target.visemeJoints && { visemeJoints: target.visemeJoints }),
      ...(target.lookAt && { lookAt: target.lookAt }),
      visemeTargets: target.visemeTargets === true,
      ...(target.facialChannels && { facialChannels: target.facialChannels }),
    }).play,
    lastExpression: null,
    lastUpdateSeconds: null,
  };
}
