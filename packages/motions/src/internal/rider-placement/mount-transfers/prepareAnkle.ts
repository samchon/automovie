import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieResolvedBones } from "@automovie/interface";

import { HUMAN_BODY_FIT_REQUIRED_TOLERANCE } from "../../body-fit/HUMAN_BODY_FIT_REQUIRED_TOLERANCE";
import type { IAnchor } from "./IAnchor";
import type { ITread } from "./ITread";

/**
 * Recover the ankle from the real witness, which can belong to the toes.
 */
export function prepareAnkle(
  tread: ITread,
  bones: IAutoMovieResolvedBones,
): IAnchor {
  const { side, frame, candidate } = tread;
  const foot =
    bones[
      side === "left"
        ? AutoMovieCoreBoneIndex.leftFoot
        : AutoMovieCoreBoneIndex.rightFoot
    ]!;
  const bone = bones[AutoMovieCoreBoneIndex[candidate.anchor.bone]]!;
  const footLocal = AutoMovieCoreRigidTransform.prepareRelative(
    { position: foot.worldPosition, rotation: foot.worldRotation },
  )(
    { position: bone.worldPosition, rotation: bone.worldRotation },
  );
  const contact = AutoMovieCoreVector3.add(
    footLocal.position,
    AutoMovieCoreQuaternion.rotateVector(
      footLocal.rotation,
      candidate.anchor.point,
    ),
  );
  const rotation = AutoMovieCoreQuaternion.multiply(
    frame.rotation,
    candidate.ankle.rotation,
  );
  const material = candidate.anchor.material;
  const target = AutoMovieCoreVector3.add(
    frame.position,
    AutoMovieCoreQuaternion.rotateVector(frame.rotation, {
      ...material,
      y: material.y + HUMAN_BODY_FIT_REQUIRED_TOLERANCE / 2,
    }),
  );
  return {
    side,
    frame,
    ankle: {
      position: AutoMovieCoreVector3.subtract(
        target,
        AutoMovieCoreQuaternion.rotateVector(rotation, contact),
      ),
      rotation,
    },
  };
}
