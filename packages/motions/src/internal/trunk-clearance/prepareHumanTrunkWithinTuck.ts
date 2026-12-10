import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { addWeightedTrunkSpineAngles } from "../trunk-authoring/addWeightedTrunkSpineAngles";
import type { IHumanTrunkPoseAxis } from "../trunk-pose/IHumanTrunkPoseAxis";
import { prepareAuthoredHumanTrunkPose } from "../trunk-pose/prepareAuthoredHumanTrunkPose";
import { prepareHumanTrunkPoseAxis } from "../trunk-pose/prepareHumanTrunkPoseAxis";

/**
 * Flex the neck, then the head, by the least angles that bring a head point's
 * circle about the hips' hinge axis onto a goal nearer that axis than the
 * point: a headbutt's partner face, which the hinge alone carries the
 * forehead past, since it only turns the point about the axis at its own
 * distance. A headbutt drives the forehead with the neck flexed and the chin
 * tucked as well as with the trunk.
 *
 * In the plane square to the hip axis, with `L1` a joint's distance from the
 * axis, `L2` the head point's from that joint and `D` the goal's from the
 * axis, the joint's angle between the axis and the point closes from its
 * present `γ0` to `γ* = acos((L1² + L2² − D²) / (2 L1 L2))`. The neck takes
 * what its flexion range leaves of `γ0 − γ*` first, and the head the rest
 * within its own range. A goal no farther from the axis than the point keeps
 * the posture.
 *
 * @param body The performer's body.
 * @param limits The performer's joint limits.
 * @returns The tucked posture, given a posture, the head point it carries and
 *   the goal, in world metres.
 */
export function prepareHumanTrunkWithinTuck(
  body: IAutoMovieMotionHumanBody,
  limits: IAutoMovieMotionHumanLimits["joints"],
): (
  posture: IAutoMovieMotionHumanPosture,
  point: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3,
  goal: IAutoMovieVector3,
) => IAutoMovieMotionHumanPosture {
  const axisOf: (posture: IAutoMovieMotionHumanPosture) => IHumanTrunkPoseAxis =
    prepareHumanTrunkPoseAxis(body);
  const bones: IHumanPoseBones = preparePoseBones(body, ["neck", "head"]);
  const authored: ReturnType<typeof prepareAuthoredHumanTrunkPose> =
    prepareAuthoredHumanTrunkPose(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    point: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3,
    goal: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPosture => {
    const hip: IHumanTrunkPoseAxis = axisOf(posture);
    const across = (offset: IAutoMovieVector3): number =>
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          offset,
          AutoMovieEngineVector3.scale(
            hip.axis,
            AutoMovieEngineVector3.dot(offset, hip.axis),
          ),
        ),
      );
    const radius = (p: IAutoMovieVector3): number =>
      across(AutoMovieEngineVector3.subtract(p, hip.point));
    const reach: number = radius(goal);
    let tucked: IAutoMovieMotionHumanPosture = posture;
    for (const joint of JOINTS) {
      const from: IAutoMovieVector3 = point(tucked);
      const far: number = radius(from);
      if (far <= reach) break;
      const resolved: IAutoMovieResolvedBones = bones(
        authored(tucked, tucked.joints),
      );
      const pivot: IAutoMovieVector3 =
        resolved[AutoMovieEngineBoneIndex[joint]]!.worldPosition;
      const near: number = radius(pivot);
      const arm: number = across(AutoMovieEngineVector3.subtract(from, pivot));
      const opening = (distance: number): number =>
        Math.acos(
          Math.min(
            1,
            Math.max(
              -1,
              (near * near + arm * arm - distance * distance) / (2 * near * arm),
            ),
          ),
        );
      const flexion: number = tucked.joints[joint]?.[0] ?? 0;
      const room: number = (limits[joint]?.flexion.maximum ?? flexion) - flexion;
      const turn: number = Math.min(
        room,
        ((opening(far) - opening(reach)) * 180) / Math.PI,
      );
      if (turn <= 0) continue;
      tucked = {
        ...tucked,
        joints: {
          ...tucked.joints,
          [joint]: addWeightedTrunkSpineAngles(
            tucked.joints[joint],
            [turn, 0, 0],
            1,
          ),
        },
      };
    }
    return tucked;
  };
}

const JOINTS = ["neck", "head"] as const;
