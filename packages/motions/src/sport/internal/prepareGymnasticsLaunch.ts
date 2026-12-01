import {
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { humanColliderBones } from "../../posture/internal/HumanColliderPlacement";

/*
 * Prepare the fixed mass-bone demand for launch readings of one unchanged
 * body/model, while every plan and both actual millisecond samples still
 * receive their original complete resolution and mass reduction.
 * Parameter body: The unchanged canonical body.
 * Parameter model: Its unchanged physical segment model.
 * Returns: A reader of an actual ballistic plan and its launch second,
 * returning world-metre COM and velocity in metres per second.
 */
export function prepareGymnasticsLaunch(
  body: IAutoMovieMotionHumanBody,
  model: IAutoMovieResolveCenterOfMass.IModel,
): (plan: IAutoMovieMotionHumanActionPlan, seconds: number) => ILaunch {
  // The bones the centre of mass reads: the colliders' for the body's own
  // mass model, else every segment's.
  const readBones: IHumanPoseBones = preparePoseBones(
    body,
    model === body.massModel
      ? humanColliderBones(body)
      : new Set<AutoMovieHumanoidBone>(
          model.segments.map(
            (
              segment: IAutoMovieResolveCenterOfMass.IModel["segments"][number],
            ): AutoMovieHumanoidBone => segment.bone,
          ),
        ),
  );
  return (plan: IAutoMovieMotionHumanActionPlan, seconds: number): ILaunch => {
    const delta: number = 1e-3;
    const resolution: IAutoMoviePoseResolution.Getter =
      prepareHumanPoseResolution();
    const projection: IAutoMovieMotionHumanPosture.Projection =
      body.projection;
    function observe(at: number): IAutoMovieVector3 {
      const raw: IAutoMovieMotionHumanPosture = plan.posture(
        at,
        undefined,
        resolution,
        projection,
      );
      const pose: IAutoMoviePose = resolveHumanPosture(body, raw, undefined, undefined, resolution).pose;
      return AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
        model,
        readBones(pose, resolution()),
      );
    }
    const one: IAutoMovieVector3 = observe(seconds + delta);
    const two: IAutoMovieVector3 = observe(seconds + 2 * delta);
    const velocity: IAutoMovieVector3 = {
      x: (two.x - one.x) / delta,
      y:
        (two.y - one.y) / delta + 1.5 * AutoMovieEngineGravity.STANDARD * delta,
      z: (two.z - one.z) / delta,
    };
    return {
      centre: {
        x: one.x - velocity.x * delta,
        y:
          one.y -
          velocity.y * delta +
          0.5 * AutoMovieEngineGravity.STANDARD * delta * delta,
        z: one.z - velocity.z * delta,
      },
      velocity,
    };
  };
}

/*
 * The two numeric observations of one actual ballistic launch, with no retained
 * pose or workspace.
 */
interface ILaunch {
  /*
   * Centre at the requested launch second, world metres.
   */
  centre: IAutoMovieVector3;

  /*
   * Measured launch velocity, metres per second.
   */
  velocity: IAutoMovieVector3;
}
