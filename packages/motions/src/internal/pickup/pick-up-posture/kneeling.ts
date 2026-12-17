import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { listed } from "../../bend-lowering/listed";
import { prepareBendLowerLateralTilt } from "../../bend-lowering/prepareBendLowerLateralTilt";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { HUMAN_TRUNK_POSE_RHYTHM } from "../../compose/HUMAN_TRUNK_POSE_RHYTHM";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { preparePickUpPostureShoulder } from "../../prop-handling/preparePickUpPostureShoulder";
import { prepareHumanTrunkPoseIncline } from "../../trunk-pose/prepareHumanTrunkPoseIncline";
import type { IStance } from "./IStance";

/**
 * Incline about the line between the hip sockets while kneeling. On a level
 * pelvis the leading local thigh flexions exactly undo the added pitch,
 * leaving the knees, shins and feet on their entered supports.
 */
export function kneeling(
  context: IAutoMovieMotionHumanActionContext<object>,
  side: AutoMovieHumanSide,
  grip: IAutoMovieVector3,
  reach?: number,
): IAutoMovieResult<IStance, IAutoMovieMotionError, null> {
  const { body } = context;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const limit: number = reach ?? body.measure.upperArm + body.measure.forearm;
  const shoulder: ReturnType<typeof preparePickUpPostureShoulder> =
    preparePickUpPostureShoulder(context, side);
  const incline: ReturnType<typeof prepareHumanTrunkPoseIncline> =
    prepareHumanTrunkPoseIncline();
  const hip: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    AutoMovieCoreVector3.add(
      body.rest[AutoMovieCoreBoneIndex.leftUpperLeg]!,
      body.rest[AutoMovieCoreBoneIndex.rightUpperLeg]!,
    ),
    0.5,
  );
  const lateral: number = prepareBendLowerLateralTilt(body, side)(entry, grip);
  const { pelvis, lumbar, thorax } = HUMAN_TRUNK_POSE_RHYTHM;
  function room(bone: AutoMovieHumanoidBone, share: number): number {
    const constraint: IAutoMovieJointConstraint = AutoMovieCoreKinematics.getConstraint(
      bone,
      body.bones[AutoMovieCoreBoneIndex[bone]]?.constraint ?? null,
    )!;
    return (constraint.flexion!.max - (entry.joints[bone]?.[0] ?? 0)) / share;
  }
  const maximum: number = Math.max(
    0,
    Math.min(
      90 - entry.pitch,
      room("leftUpperLeg", pelvis),
      room("rightUpperLeg", pelvis),
      room("spine", lumbar),
      room("chest", thorax),
    ),
  );
  function lean(
    posture: IAutoMovieMotionHumanPosture,
    degrees: number,
  ): IAutoMovieMotionHumanPosture {
    if (degrees === 0) return posture;
    const tilt: ReturnType<typeof incline> = incline(posture.joints, degrees);
    const pitch: number = posture.pitch + tilt.pitch;
    const translate: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      AutoMovieCoreQuaternion.rotateVector(humanPostureHeading(posture), hip),
      AutoMovieCoreQuaternion.rotateVector(
        humanPostureHeading({ ...posture, pitch }),
        hip,
      ),
    );
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...tilt.joints };
    for (const bone of ["leftUpperLeg", "rightUpperLeg"] as const) {
      const [x, y, z] = posture.joints[bone] ?? [0, 0, 0];
      joints[bone] = [x + tilt.pitch, y, z];
    }
    for (const bone of ["spine", "chest"] as const) {
      const [x, y, z] = listed(tilt.joints[bone], lateral, degrees / maximum);
      joints[bone] =
        [x, body.projection.values(bone, x, y, z).abduction ?? 0, z];
    }
    return {
      ...posture,
      pitch,
      root: AutoMovieCoreVector3.add(posture.root, translate),
      joints,
    };
  }
  function gap(degrees: number): number {
    return AutoMovieCoreVector3.distance(shoulder(lean(entry, degrees)), grip) -
      limit;
  }
  const low: number = gap(0);
  const high: number = low <= 0 ? low : gap(maximum);
  if (high > 0)
    return refuseHumanMotion({
      kind: "reach",
      axis: "prop",
      value: high + limit,
      feasible: { kind: "range", minimum: 0, maximum: limit, unit: "m" },
      reason: "the grip remains beyond the arm while kneeling on the entered supports",
      fix: "move closer before kneeling or place the prop nearer the body",
    }, context.entry.time, grip);
  const pitch: number = low <= 0 ? 0 : AutoMovieCoreMath.bracketedCrossing({
    f: gap,
    past: (value: number): boolean => value <= 0,
    low: 0,
    high: maximum,
    known: { low, high },
    tolerance: AutoMovieCoreRomTolerance,
  }).high;
  const lower: IStance["lower"] = (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => lean(posture, pitch * ratio);
  const at: IStance["at"] = (ratio: number): IAutoMovieMotionHumanPosture =>
    lower(entry, ratio);
  return { success: true, value: { posture: at(1), lower, at } };
}
