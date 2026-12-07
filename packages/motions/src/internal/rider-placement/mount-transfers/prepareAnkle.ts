import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieResolvedBones } from "@automovie/interface";

import { HUMAN_BODY_FIT_REQUIRED_TOLERANCE } from "../../body-fit/HUMAN_BODY_FIT_REQUIRED_TOLERANCE";
import type { IAnchor } from "./IAnchor";
import type { ITread } from "./ITread";

/**
 * Recover the ankle from the real witness, which can belong to the toes.
 */
export function prepareAnkle(tread: ITread, bones: IAutoMovieResolvedBones): IAnchor {
  const { side, frame, candidate } = tread;
  const foot =
    bones[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftFoot
        : AutoMovieEngineBoneIndex.rightFoot
    ]!;
  const bone = bones[AutoMovieEngineBoneIndex[candidate.anchor.bone]]!;
  const footLocal = AutoMovieEngineRigidTransform.prepareRelative(
    { position: foot.worldPosition, rotation: foot.worldRotation },
  )(
    { position: bone.worldPosition, rotation: bone.worldRotation },
  );
  const contact = AutoMovieEngineVector3.add(
    footLocal.position,
    AutoMovieEngineQuaternion.rotateVector(
      footLocal.rotation,
      candidate.anchor.point,
    ),
  );
  const rotation = AutoMovieEngineQuaternion.multiply(
    frame.rotation,
    candidate.ankle.rotation,
  );
  const material = candidate.anchor.material;
  const target = AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      ...material,
      y: material.y + HUMAN_BODY_FIT_REQUIRED_TOLERANCE / 2,
    }),
  );
  return {
    side,
    frame,
    ankle: {
      position: AutoMovieEngineVector3.subtract(
        target,
        AutoMovieEngineQuaternion.rotateVector(rotation, contact),
      ),
      rotation,
    },
  };
}
