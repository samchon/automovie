import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareReadHumanLimbSeed } from "../../body-kinematics/prepareReadHumanLimbSeed";
import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";
import type { IAdmittedResult } from "./IAdmittedResult";
import type { ITread } from "./ITread";

export function admitted(
  body: IAutoMovieMotionHumanBody,
  tread: ITread,
  pose: IAutoMoviePose,
  bones: IAutoMovieResolvedBones,
  witness:
    | IAutoMovieMotionHumanBodyFitTypes.IExteriorContactResidual
    | undefined,
): IAdmittedResult | undefined {
  if (witness === undefined) return undefined;
  const { side, frame, plate } = tread;
  const footBone = side === "left" ? "leftFoot" : "rightFoot";
  const foot = bones[AutoMovieEngineBoneIndex[footBone]]!;
  const knee =
    bones[
      AutoMovieEngineBoneIndex[
        side === "left" ? "leftLowerLeg" : "rightLowerLeg"
      ]
    ]!;
  const local = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(frame.rotation),
    AutoMovieEngineVector3.subtract(witness.pointB, frame.position),
  );
  const { min, max } = plate.bounds;
  const top = {
    x: Math.max(min.x, Math.min(max.x, local.x)),
    y: max.y,
    z: Math.max(min.z, Math.min(max.z, local.z)),
  };
  const bearing = AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, top),
  );
  if (
    AutoMovieEngineVector3.distance(witness.pointA, bearing) >
    HUMAN_FOOT_BEARING
  )
    return undefined;
  const seed = prepareReadHumanLimbSeed(
    body,
    side === "left" ? "leftLeg" : "rightLeg",
  )(pose);
  return {
    bearing,
    goal: {
      point: foot.worldPosition,
      rotation: foot.worldRotation,
      bend: knee.worldPosition,
      contact: AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(foot.worldRotation),
        AutoMovieEngineVector3.subtract(bearing, foot.worldPosition),
      ),
      planted: true,
      ...(seed === null ? {} : { seed }),
    },
  };
}
