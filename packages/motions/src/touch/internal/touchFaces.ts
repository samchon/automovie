import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The point a two-handed touch turns the trunk toward: the middle of the two
 * hands' regions, when it lies off to one side beyond the shoulders. Two hands
 * on one thing beside the body, as a disarm's hands on a partner's armed wrist
 * and the weapon, are reached by turning the chest toward it, so each arm
 * reaches from the side the thing lies on and neither crosses the body. A
 * middle between the shoulders asks no turn.
 * Parameter bones: The performer's bones as the touch is entered.
 * Parameter entry: The posture the touch is entered from.
 * Returns: For the two regions' points, the middle of the two regions, or none
 * when it lies between the shoulders.
 */
export function prepareTouchFaces(
  bones: IAutoMovieResolvedBones,
  entry: IAutoMovieMotionHumanPosture,
): (
  first: IAutoMovieVector3,
  second: IAutoMovieVector3,
) => IAutoMovieVector3 | undefined {
  const left: IAutoMovieResolvedBone | undefined = bones[AutoMovieEngineBoneIndex.leftUpperArm];
  const right: IAutoMovieResolvedBone | undefined = bones[AutoMovieEngineBoneIndex.rightUpperArm];
  if (left === undefined || right === undefined)
    return (): undefined => undefined;
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    left.worldPosition,
    right.worldPosition,
  )(0.5);
  const span: number =
    Math.hypot(
      left.worldPosition.x - right.worldPosition.x,
      left.worldPosition.z - right.worldPosition.z,
    ) / 2;
  const yaw: number = (entry.yaw * Math.PI) / 180;
  const cos: number = Math.cos(yaw);
  const sin: number = Math.sin(yaw);
  return (
    first: IAutoMovieVector3,
    second: IAutoMovieVector3,
  ): IAutoMovieVector3 | undefined => {
    const middle: IAutoMovieVector3 =
      AutoMovieEngineVector3.prepareLerp(first, second)(0.5);
    const aside: number =
      (middle.x - centre.x) * cos - (middle.z - centre.z) * sin;
    return Math.abs(aside) > span ? middle : undefined;
  };
}
