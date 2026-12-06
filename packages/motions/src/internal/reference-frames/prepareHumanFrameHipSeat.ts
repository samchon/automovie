import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPostureBones } from "./prepareHumanPostureBones";

/** The pelvis's upper outer support point follows the hips, with chest axes. */
export function prepareHumanFrameHipSeat(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const body: IAutoMovieMotionHumanBody = context.body;
  // Equal upward and outward components select an upper outer support
  // point as the crest proxy (Godot 8bcb7986, godot_shape_3d.cpp, get_support).
  const outward: IAutoMovieVector3 = {
    x: side === "left" ? 1 : -1,
    y: 1,
    z: 0,
  };
  let point: IAutoMovieVector3 | undefined;
  let reach: number = -Infinity;
  for (const segment of body.colliders.segments) {
    if (segment.bone !== "hips") continue;
    const pose: IAutoMovieRigidTransform = {
      position: segment.offset,
      rotation: segment.rotation,
    };
    const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(pose.rotation),
      outward,
    );
    for (const shape of segment.shapes) {
      const candidate: IAutoMovieVector3 =
        AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor(shape)(
          pose,
          direction,
        ).point;
      const support: number = AutoMovieEngineVector3.dot(candidate, outward);
      if (support > reach) {
        point = candidate;
        reach = support;
      }
    }
  }
  if (point === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "target.name",
      value: "hipSeat",
      reason: "the body has no pelvis collider to support the seat",
      fix: "use a body with a pelvis collider or name a supported site",
    });
  const local: IAutoMovieVector3 = point;
  const posed: ReturnType<typeof prepareHumanPostureBones> =
    prepareHumanPostureBones(body, ["hips", "chest"]);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
    const bones: IAutoMovieResolvedBones = posed(posture);
    const hips: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex.hips]!;
    return {
      position: AutoMovieEngineVector3.add(
        hips.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(hips.worldRotation, local),
      ),
      rotation: bones[AutoMovieEngineBoneIndex.chest]!.worldRotation,
    };
  };
}
