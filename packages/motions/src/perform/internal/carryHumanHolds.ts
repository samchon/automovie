import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { humanLimbReference } from "../../posture/internal/humanLimbReference";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { preparePosedHumanFrame } from "./readHumanFrame";

/*
 * The holds a person's actions left, each with its holding arm in the moving
 * frame the action that took hold left it in once that action is placed, which
 * later actions carry; a prop held from the film's start keeps the standing
 * posture's, the arm riding the chest.
 *
 * The frame is the bone the action's own goal for that arm rode there (`on`). A
 * goal laid in the world names none and rides the chest: the arms hang from the
 * upper trunk, so an object held before the body follows it through a walk,
 * while the pelvis turns and sways against the chest with every step (the
 * counter rotation of gait).
 */
export function carryHumanHolds(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
): IAutoMovieMotionHumanSegment.IHeld[] {
  const { body } = person.performer;
  const posed: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
    preparePosedHumanFrame(body);
  return person.holds.map(
    (
      held: IAutoMovieMotionHumanSegment.IHeld,
    ): IAutoMovieMotionHumanSegment.IHeld => {
      if (held.source === undefined)
        return held.carry === undefined
          ? {
              ...held,
              carry: captured(
                body,
                held.side,
                CARRIED,
                resolveHumanPosture(body, person.initial).pose,
              ),
            }
          : held;
      if (held.source.entry !== segment.entry) return held;
      const time: number = Math.max(held.from, segment.end);
      return {
        ...held,
        carry: captured(
          body,
          held.side,
          framed(segment, held.side, time) ?? CARRIED,
          posed(segment.composed.read(time).posture),
        ),
      };
    },
  );
}

/*
 * The bone an action's goal for an arm rides at a film second; none for a goal
 * laid in the world and for an arm with none.
 */
function framed(
  segment: IAutoMovieMotionHumanSegment,
  side: AutoMovieHumanSide,
  time: number,
): AutoMovieHumanoidBone | undefined {
  return segment.motion.tracks
    .filter(
      (
        track: IAutoMovieMotionHumanPreparedTrack,
      ): track is IAutoMovieMotionHumanPreparedPosture =>
        track.type === "posture" && track.channels.includes(`${side}Arm`),
    )
    .map(
      (
        track: IAutoMovieMotionHumanPreparedPosture,
      ): AutoMovieHumanoidBone | undefined =>
        track.read(Math.min(segment.motion.duration, time - segment.start))
          .limbs[`${side}Arm`]?.on,
    )
    .at(-1);
}

/*
 * A holding arm in a bone's frame, with the grasp its hand keeps.
 */
function captured(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  frame: AutoMovieHumanoidBone,
  pose: IAutoMoviePose,
): IAutoMovieMotionHumanSegment.ICarry {
  const arm: AutoMovieHumanLimb = `${side}Arm`;
  const bones: IAutoMovieResolvedBones = poseBones(body, pose, [
    frame,
    `${side}Hand`,
    `${side}LowerArm`,
  ]);
  const anchor: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[frame]]!;
  const hand: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    anchor.worldRotation,
  );
  function local(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, anchor.worldPosition),
    );
  }
  const digits: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of pose.joints)
    if (motionHumanChannel(joint.bone) === `${side}Hand`)
      digits[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
  return {
    frame,
    position: local(hand.worldPosition),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(inverse, hand.worldRotation),
    ),
    elbow: local(
      bones[AutoMovieEngineBoneIndex[`${side}LowerArm`]]!.worldPosition,
    ),
    reference: humanLimbReference(pose, arm),
    digits,
  };
}

/*
 * The bone a hold laid in the world is carried on: the chest, the upper trunk
 * the arms hang from, not the pelvis that turns against it in gait.
 */
const CARRIED: AutoMovieHumanoidBone = "chest";
