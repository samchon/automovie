import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";
import type { HumanFrameBefore } from "../../authoring/internal/HumanFrameBefore";
import type { HumanFrameDelay } from "../../authoring/internal/HumanFrameDelay";
import type { HumanPostureAt } from "../../authoring/internal/HumanPostureAt";
import { humanFrameScope } from "../../authoring/internal/humanFrameScope";
import { prepareHumanFramePosture } from "./prepareHumanFramePosture";

/** Read the midpoint of the displayed thigh fronts in their horizontal heading. */
export function prepareHumanLapFrame(
  context: IAutoMovieMotionHumanActionContext,
  entity: string | undefined,
  props: { before: HumanFrameBefore | undefined; delay: HumanFrameDelay },
): (film: number, input?: HumanPostureAt) => IAutoMovieRigidTransform {
  const subject: string = entity ?? context.subject;
  const partner: IAutoMovieMotionHumanPerformerReader | undefined =
    subject === context.subject ? undefined : context.performer(subject);
  const body: IAutoMovieMotionHumanActionContext["body"] = partner?.body ?? context.body;
  const left: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.regions.thighFrontLeft;
  const right: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.regions.thighFrontRight;
  const requested: readonly AutoMovieHumanoidBone[] = [
    ...LEGS,
    left.bone,
    right.bone,
  ];

  const offset: number = context.offset;
  const delay: HumanFrameDelay = props.delay;
  let bonesAt: (film: number, input?: HumanPostureAt) => IAutoMovieResolvedBones;
  if (partner === undefined) {
    const read = prepareHumanFramePosture(context, props.before);
    const posed = humanFrameScope.preparePosed(body, requested);
    bonesAt = (film, input) => posed(read(film - offset, input));
  } else {
    const bones = partner.prepareBones(requested);
    bonesAt = (film) => bones(film - (typeof delay === "number" ? delay : delay(film)));
  }
  // sitOnLap.ts at eb9a001caed3a263b994c92a27c0cd49d8ac988f reads the same
  // thigh sites and the heading from the mean hip to the mean knee.
  return (film: number, input?: HumanPostureAt): IAutoMovieRigidTransform => {
    const bones: IAutoMovieResolvedBones = bonesAt(film, input);
    const hips: IAutoMovieVector3 = midpoint(
      bones[AutoMovieEngineBoneIndex.leftUpperLeg]!.worldPosition,
      bones[AutoMovieEngineBoneIndex.rightUpperLeg]!.worldPosition,
    );
    const knees: IAutoMovieVector3 = midpoint(
      bones[AutoMovieEngineBoneIndex.leftLowerLeg]!.worldPosition,
      bones[AutoMovieEngineBoneIndex.rightLowerLeg]!.worldPosition,
    );
    const dx: number = knees.x - hips.x;
    const dz: number = knees.z - hips.z;
    if (dx === 0 && dz === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "target.entity",
        value: subject,
        reason: "the thighs have no horizontal heading",
        fix: "seat the performer with their knees ahead of their hips",
      });
    return {
      position: midpoint(
        sitePoint(left.point, bones[AutoMovieEngineBoneIndex[left.bone]]!),
        sitePoint(right.point, bones[AutoMovieEngineBoneIndex[right.bone]]!),
      ),
      rotation: humanFrameTurn((Math.atan2(dx, dz) * 180) / Math.PI),
    };
  };
}

/** Place a thigh's local site on its displayed bone. */
function sitePoint(point: IAutoMovieVector3, bone: IAutoMovieResolvedBone): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    bone.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, point),
  );
}

/** The point halfway between two world positions. */
function midpoint(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineVector3.prepareLerp(a, b)(0.5);
}

const LEGS: readonly AutoMovieHumanoidBone[] = [
  "leftUpperLeg",
  "rightUpperLeg",
  "leftLowerLeg",
  "rightLowerLeg",
];
