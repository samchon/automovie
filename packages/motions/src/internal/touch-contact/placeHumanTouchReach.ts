import type {
  IAutoMovieMotionHumanBody,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieVector3,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";
import { prepareLaidHumanTouchReach } from "./prepareLaidHumanTouchReach";

/**
 * The shortest reach of one hand to a point: from its arm at the entry to the
 * arm laid there with the elbow hung naturally, its effector's skin on the
 * point and the point's normal looking back at the performer, level, as a
 * mutual meeting lays two hands on their shared point.
 * Parameter body: The body.
 * Parameter entry: The posture and the pose the arm leaves from.
 * Parameter side: The hand.
 * Parameter effector: The part of the hand that meets the point.
 * Parameter point: The point, world.
 * Parameter tangent: Which tangent the effector lies along.
 * Parameter facing: The contact's outward normal, when the frame fixes it.
 * Returns: Seconds.
 */
export function placeHumanTouchReach(
  body: IAutoMovieMotionHumanBody,
  entry: IPlaceEntry,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  point: IAutoMovieVector3,
  tangent: IAutoMovieMotionHumanTouchForm.Tangent,
  facing?: IAutoMovieVector3,
): number {
  const reached: IAutoMovieMotionHumanPosture = entry.posture;
  const back: IAutoMovieVector3 = {
    x: reached.root.x - point.x,
    y: 0,
    z: reached.root.z - point.z,
  };
  const length: number = Math.hypot(back.x, back.z);
  const yaw: number = (reached.yaw * Math.PI) / 180;
  const normal: IAutoMovieVector3 =
    facing ??
    (length > 1e-6
      ? { x: back.x / length, y: 0, z: back.z / length }
      : { x: -Math.sin(yaw), y: 0, z: -Math.cos(yaw) });
  return prepareLaidHumanTouchReach(
    body,
    reached,
    entry.pose,
    side,
    effector,
  )({ point, normal }, tangent);
}

/**
 * The record of `IPlaceEntry`'s site.
 */
type IPlaceEntry = {
  posture: IAutoMovieMotionHumanPosture;
  pose: IAutoMoviePose;
};
