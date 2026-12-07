import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { solveHumanCarryAbduction } from "../body-kinematics/solveHumanCarryAbduction";
import { prepareOmitHumanLimbs } from "../limb-chain-placement/prepareOmitHumanLimbs";
import { humanFrameLimbPlaceJoints } from "./humanFrameLimbPlaceJoints";
import { prepareHumanPostureBones } from "./prepareHumanPostureBones";

/** Both carry grips and the chest use one posed bone demand. */
export function prepareHumanFrameBoxCarry(
  context: IAutoMovieMotionHumanActionContext,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const body: IAutoMovieMotionHumanBody = context.body;
  const elbow: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "carry.elbow",
  }).value;
  const carried: IAutoMovieMotionHumanPosture["joints"] = {
    ...humanFrameLimbPlaceJoints(
      "left", "arm", solveHumanCarryAbduction(body, "left", elbow), elbow,
    ),
    ...humanFrameLimbPlaceJoints(
      "right", "arm", solveHumanCarryAbduction(body, "right", elbow), elbow,
    ),
  };
  const { gripLeft, gripRight } = body.surfaces.sockets;
  const posed: ReturnType<typeof prepareHumanPostureBones> =
    prepareHumanPostureBones(body, [
      gripLeft.bone,
      gripRight.bone,
      "chest",
    ]);
  const left: number = AutoMovieEngineBoneIndex[gripLeft.bone];
  const right: number = AutoMovieEngineBoneIndex[gripRight.bone];
  const omit: ReturnType<typeof prepareOmitHumanLimbs> =
    prepareOmitHumanLimbs(["leftArm", "rightArm"]);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
    const bones: IAutoMovieResolvedBones = posed({
      ...posture,
      joints: { ...posture.joints, ...carried },
      limbs: omit(posture.limbs),
    });
    const l: IAutoMovieResolvedBone = bones[left]!;
    const r: IAutoMovieResolvedBone = bones[right]!;
    // Godot 8bcb7986, transform_3d.cpp, interpolates the origin independently.
    return {
      position: AutoMovieEngineVector3.prepareLerp(
        AutoMovieEngineVector3.add(
          l.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(l.worldRotation, gripLeft.point),
        ),
        AutoMovieEngineVector3.add(
          r.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(r.worldRotation, gripRight.point),
        ),
      )(0.5),
      rotation: bones[AutoMovieEngineBoneIndex.chest]!.worldRotation,
    };
  };
}
