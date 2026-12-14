import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanColliderMinima } from "../collider-placement/bounds/prepareHumanColliderMinima";
import { prepareStrikingTrunkBones } from "../striking-body/prepareStrikingTrunkBones";
import type { ISupportPinFloor } from "./ISupportPinFloor";
import { prepareSupportContactForm } from "./prepareSupportContactForm";

/**
 * Read the pin and floor of a support interval's direct joint blend together.
 * Parameter body: The unchanged body and collider profile.
 * Parameter contact: The contact pinned by the interval's root.
 * Parameter at: The material contact's captured target or unnamed floor place,
 * world metres.
 * Returns: A reader of the blend's exact pin and floor from the same forward
 * kinematics.
 */
export function prepareSupportPinFloor(
  body: IAutoMovieMotionHumanBody,
  contact: IAutoMovieMotionHumanSupport.IContact,
  at: IAutoMovieVector3 | null,
  form: ReturnType<typeof prepareSupportContactForm> = prepareSupportContactForm(
    body,
    false,
  ),
  minima: (bones: IAutoMovieResolvedBones) => number[] = prepareHumanColliderMinima(
    body,
  ),
  posedByBone?: Map<
    AutoMovieHumanoidBone,
    (
      posture: IAutoMovieMotionHumanPosture,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ) => IAutoMovieResolvedBones
  >,
): (
  posture: IAutoMovieMotionHumanPosture,
  projection: IAutoMovieMotionHumanPosture.Projection,
) => ISupportPinFloor {
  const target: IAutoMovieMotionHumanBodyFitTypes.ITarget =
    form(contact)(at).target;
  const index: number = AutoMovieEngineBoneIndex[target.bone];
  let posed:
    | ((
        posture: IAutoMovieMotionHumanPosture,
        projection?: IAutoMovieMotionHumanPosture.Projection,
      ) => IAutoMovieResolvedBones)
    | undefined = posedByBone?.get(target.bone);
  if (posed === undefined) {
    const requested: readonly AutoMovieHumanoidBone[] = [
      ...body.colliders.bones,
      target.bone,
    ];
    posed = prepareStrikingTrunkBones(body, requested);
    posedByBone?.set(target.bone, posed);
  }
  const readBones = posed;
  const offset: IAutoMovieVector3 = target.point ?? { x: 0, y: 0, z: 0 };
  return (
    posture: IAutoMovieMotionHumanPosture,
    projection: IAutoMovieMotionHumanPosture.Projection,
  ): ISupportPinFloor => {
    const bones: IAutoMovieResolvedBones = readBones(
      {
        ...posture,
        root: { ...posture.root, y: 0 },
      },
      projection,
    );
    const bone: IAutoMovieResolvedBone = bones[index]!;
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, offset),
    );
    return {
      point: { ...point, y: point.y + posture.root.y },
      floor: -minima(bones)[0]!,
    };
  };
}
