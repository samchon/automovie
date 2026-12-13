import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareSwingAnkleAt } from "../../action-preparation/prepareSwingAnkleAt";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";
import { standSwingLeg } from "../../foot-support/standSwingLeg";
import { prepareHumanLimbReference } from "../../mobility-aids/crutches/prepareHumanLimbReference";
import { prepareReadPreparedRotation } from "../../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../../prepared-track-sampling/prepareReadPreparedVector";
import type { IWalkFootEnd } from "../../walk-foot-contacts/IWalkFootEnd";
import { WALK_NATIVE_SWING_LIFT } from "../../walk-foot-contacts/WALK_NATIVE_SWING_LIFT";
import { prepareLevelClearance } from "../../walk-foot-contacts/prepare-walk-foot-swing/prepareLevelClearance";
import { prepareWalkFootSwing } from "../../walk-foot-contacts/prepareWalkFootSwing";
import type { ISegment } from "./ISegment";
import type { IStandSwing } from "./IStandSwing";

/**
 * Finish a step in world space while the trunk inertializes.
 *
 * Blending the leg joints alone can send the toe below the floor.
 * The same swing as the gait carries the released ankle to the stand track.
 *
 * @param body The displayed performer.
 * @param segment The placed stand and its outgoing foot state.
 * @returns The free leg and its goal over the blend, if one foot is in swing.
 */
export function prepareStandSwing(
  body: IAutoMovieMotionHumanBody,
  segment: ISegment,
): IStandSwing | undefined {
  const { transition, context: { entry } }: ISegment = segment;
  if (transition?.kind !== "inertialize" || transition.offset === undefined)
    return undefined;
  const track: ReturnType<typeof standSwingLeg> = standSwingLeg(segment.name, entry, segment.motion);
  if (track === undefined) return undefined;
  const side: AutoMovieHumanSide = track.limb === "leftLeg" ? "left" : "right";
  const limb: IStandSwing["limb"] = `${side}Leg`;
  const toes: "leftToes" | "rightToes" = `${side}Toes`;
  const knee: "leftLowerLeg" | "rightLowerLeg" = `${side}LowerLeg`;
  const hip: "leftUpperLeg" | "rightUpperLeg" = `${side}UpperLeg`;
  const foot: IAutoMovieMotionHumanEntryState.IFoot = entry.feet[side];
  const to: IWalkFootEnd = {
    ankle: prepareReadPreparedVector(track.position)(track.end),
    rotation: prepareReadPreparedRotation(track.rotation)(track.end),
    toes: 0,
  };
  const low: ReturnType<typeof prepareLevelClearance> = prepareLevelClearance(body, side);
  const floor: number = low(to, to.toes);
  const lateral: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    foot.rotation, { x: 1, y: 0, z: 0 },
  );
  const from: IWalkFootEnd = {
    ...foot,
    toes: entry.pose.joints.find((joint: IAutoMovieJointPose): boolean => joint.bone === toes)?.flexion ?? 0,
  };
  const swing: ReturnType<typeof prepareWalkFootSwing> = prepareWalkFootSwing(body, side, {
    from,
    velocity: foot.velocity,
    rates: {
      pitch: -AutoMovieEngineVector3.dot(foot.spin, lateral) * 180 / Math.PI,
      toes: entry.velocity.joints[AutoMovieEngineBoneIndex[toes]]?.[0] ?? 0,
    },
    to,
    end: transition.duration,
    lift: WALK_NATIVE_SWING_LIFT,
    // A foot already in flight has no toe-off anchor to hold.
    airborne: low(from, from.toes) - floor > HUMAN_FOOT_BEARING,
    settles: true,
    impact: false,
    clearanceAt: (placement: IAutoMovieMotionHumanFoot.IPlacement, flexion: number): number =>
      low(placement, flexion) - floor,
  });
  const range: ReturnType<typeof prepareSwingAnkleAt> = prepareSwingAnkleAt(body, side, foot.rotation);
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [hip, knee]);
  const reference: ReturnType<typeof prepareHumanLimbReference> = prepareHumanLimbReference(limb);
  return {
    limb,
    read(
      t: number,
      pose: IAutoMoviePose,
      joints: IAutoMovieMotionHumanPosture["joints"],
    ): IAutoMovieHumanLimbGoal {
      const u: number = (t - transition.cut) / transition.duration;
      const step: IAutoMovieMotionHumanWalkFoot.IFoot = swing(u);
      const legBones: IAutoMovieResolvedBones = bones(pose);
      const placement: IAutoMovieMotionHumanFoot.IPlacement = range(
        step.placement,
        u,
        legBones[AutoMovieEngineBoneIndex[hip]]!.worldPosition,
      );
      joints[toes] = [step.toes, 0, 0];
      return {
        point: placement.ankle,
        rotation: placement.rotation,
        bend: legBones[AutoMovieEngineBoneIndex[knee]]!.worldPosition,
        reference: reference(pose),
      };
    },
  };
}
