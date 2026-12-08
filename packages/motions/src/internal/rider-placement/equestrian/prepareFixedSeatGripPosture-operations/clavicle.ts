import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { RADIANS } from "../../../angle-units/RADIANS";
import type { FixedSeatAngles } from "../FixedSeatAngles";
import type { FixedSeatJoints } from "../FixedSeatJoints";
import type { FixedSeatPair } from "../FixedSeatPair";
import type { OptionalAxes } from "./OptionalAxes";
import type { OptionalBone } from "./OptionalBone";
import type { OptionalClavicle } from "./OptionalClavicle";
import type { OptionalConstraint } from "./OptionalConstraint";
import type { OptionalFrame } from "./OptionalFrame";
import { range } from "./range";

export function clavicle(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  bones: IAutoMovieResolvedBones,
  entry: FixedSeatJoints,
  bearing: IAutoMovieVector3,
): OptionalClavicle {
  const name: "leftShoulder" | "rightShoulder" =
    side === "left" ? "leftShoulder" : "rightShoulder";
  const left: boolean = side === "left";
  const bone: OptionalBone = body.bones[AutoMovieEngineBoneIndex[name]],
    upper: OptionalBone =
      body.bones[
        left
          ? AutoMovieEngineBoneIndex.leftUpperArm
          : AutoMovieEngineBoneIndex.rightUpperArm
      ],
    elbow: OptionalBone =
      body.bones[
        left
          ? AutoMovieEngineBoneIndex.leftLowerArm
          : AutoMovieEngineBoneIndex.rightLowerArm
      ],
    hand: OptionalBone =
      body.bones[
        left
          ? AutoMovieEngineBoneIndex.leftHand
          : AutoMovieEngineBoneIndex.rightHand
      ];
  const placed: IAutoMovieResolvedBone | undefined =
    bones[AutoMovieEngineBoneIndex[name]];
  const limit: OptionalConstraint =
    bone?.constraint ?? AutoMovieEngineDefaultHumanoidRom[name];
  const axes: OptionalAxes = body.poseResolution.jointAxes[name];
  if (
    !bone ||
    !placed ||
    !limit ||
    !axes ||
    upper?.parent !== name ||
    elbow?.parent !== upper.bone ||
    hand?.parent !== elbow.bone ||
    limit.twist !== null ||
    limit.swingTwist !== undefined ||
    (limit.swingDeg !== undefined && limit.swingDeg !== null) ||
    axes.flexion.y !== 1 ||
    axes.abduction.z !== 1 ||
    upper.rest.translation.y !== 0
  )
    return undefined;
  const v: IAutoMovieVector3 = upper.rest.translation,
    flexFrame: OptionalFrame = AutoMovieEngineHumanoidRestFrame[name]?.flexion,
    abductFrame: OptionalFrame =
      AutoMovieEngineHumanoidRestFrame[name]?.abduction;
  const flexionRig = AutoMovieEngineKinematics.prepareToRigAngle(flexFrame);
  const abductionRig = AutoMovieEngineKinematics.prepareToRigAngle(abductFrame);
  const angles: FixedSeatAngles = entry[name] ?? [0, 0, 0];
  const flex: FixedSeatPair = range(limit.flexion, flexionRig),
    far: number = Math.max(Math.abs(flex[0]), Math.abs(flex[1]));
  // A fixed sign of the flexed lateral component separates elevation from protraction.
  if (
    far >= Math.PI / 2 ||
    Math.abs(v.x) * Math.cos(far) <= Math.abs(v.z) * Math.sin(far)
  )
    return undefined;
  return {
    side,
    bone: name,
    placed,
    tip: v,
    length: AutoMovieEngineVector3.length(v),
    arm:
      AutoMovieEngineVector3.length(elbow.rest.translation) +
      AutoMovieEngineVector3.length(hand.rest.translation),
    sign: Math.sign(v.x),
    flex,
    abduct: range(limit.abduction, abductionRig),
    flexionClinical: AutoMovieEngineKinematics.prepareToClinicalAngle(flexFrame),
    abductionClinical: AutoMovieEngineKinematics.prepareToClinicalAngle(abductFrame),
    entry: angles,
    rel: AutoMovieEngineVector3.subtract(placed.worldPosition, bearing),
    start: [
      (flexionRig(angles[0]) ?? 0) * RADIANS,
      (abductionRig(angles[1]) ?? 0) * RADIANS,
    ],
  };
}
