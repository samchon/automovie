import {
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareGymnasticsFrame } from "./prepareGymnasticsFrame";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";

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
): (plan: IAutoMovieMotionHumanActionPlan, t: number) => ILaunch {
  // The bones the centre of mass reads: the colliders' for the body's own
  // mass model, else every segment's.
  const readBones: IHumanPoseBones = preparePoseBones(
    body,
    model === body.massModel
      ? body.colliders.bones
      : prepareGymnasticsFrame.requested([], model),
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const centreOf: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(model);
  const delta: number = 1e-3;
  const projection: IAutoMovieMotionHumanPosture.Projection = body.projection;
  return (plan: IAutoMovieMotionHumanActionPlan, t: number): ILaunch => {
    function observe(later: number): IAutoMovieVector3 {
      const raw: IAutoMovieMotionHumanPosture = plan.posture(
        later,
        undefined,
        projection,
      );
      const pose: IAutoMoviePose = resolve(raw).pose;
      return centreOf(readBones(pose));
    }
    const one: IAutoMovieVector3 = observe(t + delta);
    const two: IAutoMovieVector3 = observe(t + 2 * delta);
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
