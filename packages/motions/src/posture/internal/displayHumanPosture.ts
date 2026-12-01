import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";
import { refitHumanPosture } from "./refitHumanPosture";
import { resolveHumanPosture } from "./resolveHumanPosture";

/*
 * The pose a posture displays, as a performance's evaluator shows it: the
 * posture resolved (`resolveHumanPosture`), every joint projected into the
 * body's range of motion (`IAutoMovieMotionHumanBody.projection`), then each
 * planted limb fitted again on that clamped pose (`refitHumanPosture`), so the
 * clamp never lifts a plant. The planted refit is the evaluator's last stage,
 * which an animation system runs after its range constraints so contacts stay
 * exact (ozz-animation 744eb9d, samples/foot_ik/sample_foot_ik.cc, the foot
 * IK applied after the sampled and clamped pose).
 * Parameter body: The performer's body.
 * Parameter posture: The posture.
 * Parameter base: A pose whose joints stand for the bones the posture neither
 * sets nor solves; clinical zero when absent.
 * Returns: The displayed pose, a fresh pose.
 */
export function displayHumanPosture(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  base?: IAutoMoviePose,
): IAutoMoviePose {
  const resolved: IAutoMoviePose = resolveHumanPosture(
    body,
    posture,
    base,
    undefined,
  ).pose;
  const clamped: IAutoMoviePose = body.projection(resolved);
  const plants: IAutoMovieMotionHumanPosture["limbs"] = Object.fromEntries(
    Object.entries(posture.limbs).filter(
      ([, goal]: [string, IAutoMovieHumanLimbGoal]): boolean =>
        goal.planted === true,
    ),
  );
  if (Object.keys(plants).length === 0) return clamped;
  return refitHumanPosture(body, clamped, plants, {}).pose;
}
