import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanLimbFitFrame,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The frame a fit of a pose and a goal is solved in, or null when it stays in
 * the world.
 * Parameter pose: The pose before the fit.
 * Parameter goal: The limb's goal.
 * Returns: The frame, or null.
 */
export function HumanLimbFitFrame(
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
): IAutoMovieMotionHumanLimbFitFrame.IFrame | null {
  if (
    pose.root === null ||
    goal.on !== undefined ||
    goal.clear !== undefined ||
    goal.clearExternal !== undefined ||
    goal.rests !== undefined
  )
    return null;
  const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(pose.root.rotation, {
    x: 0,
    y: 0,
    z: 1,
  });
  const heading: number = (Math.atan2(ahead.x, ahead.z) * 180) / Math.PI;
  return {
    x: pose.root.translation.x,
    y: pose.root.translation.y,
    z: pose.root.translation.z,
    into: about(-heading),
  };
}

/*
 * The turn about the world's up.
 */
const about: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

/*
 * A world point in the frame.
 * Parameter frame: The frame.
 * Parameter point: The point, world metres.
 * Returns: The point in the frame.
 */
export function frameHumanLimbPoint(
  frame: IAutoMovieMotionHumanLimbFitFrame.IFrame,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(frame.into, {
    x: point.x - frame.x,
    y: point.y - (frame.y ?? 0),
    z: point.z - frame.z,
  });
}

/*
 * A pose in the frame: its root moved and turned; its joints as they are.
 * Parameter frame: The frame.
 * Parameter pose: The pose, with a root.
 * Returns: The pose in the frame.
 */
export function frameHumanLimbPose(
  frame: IAutoMovieMotionHumanLimbFitFrame.IFrame,
  pose: IAutoMoviePose,
): IAutoMoviePose {
  if (pose.root === null) return pose;
  return {
    ...pose,
    root: {
      ...pose.root,
      translation: frameHumanLimbPoint(frame, pose.root.translation),
      rotation: AutoMovieEngineQuaternion.multiply(frame.into, pose.root.rotation),
    },
  };
}

/*
 * A goal in the frame: its point and bend moved and its rotation turned;
 * everything else as it is, its contact too, which lies in the end joint's
 * own rest frame (`HumanPosture.IGoal.contact`) and turns with the joint.
 * Parameter frame: The frame.
 * Parameter goal: The goal, attached to no bone and naming no collider.
 * Returns: The goal in the frame.
 */
export function frameHumanLimbGoal(
  frame: IAutoMovieMotionHumanLimbFitFrame.IFrame,
  goal: IAutoMovieHumanLimbGoal,
): IAutoMovieHumanLimbGoal {
  return {
    ...goal,
    point: frameHumanLimbPoint(frame, goal.point),
    bend: frameHumanLimbPoint(frame, goal.bend),
    ...(goal.rotation === undefined
      ? {}
      : { rotation: AutoMovieEngineQuaternion.multiply(frame.into, goal.rotation) }),
  };
}
