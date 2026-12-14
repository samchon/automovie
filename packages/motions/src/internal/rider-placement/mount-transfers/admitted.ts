import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareReadHumanLimbSeed } from "../../body-kinematics/prepareReadHumanLimbSeed";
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
  const foot = bones[AutoMovieCoreBoneIndex[footBone]]!;
  const knee =
    bones[
      AutoMovieCoreBoneIndex[
        side === "left" ? "leftLowerLeg" : "rightLowerLeg"
      ]
    ]!;
  const local = AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.inverse(frame.rotation),
    AutoMovieCoreVector3.subtract(witness.pointB, frame.position),
  );
  const { min, max } = plate.bounds;
  const top = {
    x: Math.max(min.x, Math.min(max.x, local.x)),
    y: max.y,
    z: Math.max(min.z, Math.min(max.z, local.z)),
  };
  const bearing = AutoMovieCoreVector3.add(
    frame.position,
    AutoMovieCoreQuaternion.rotateVector(frame.rotation, top),
  );
  if (
    AutoMovieCoreVector3.distance(witness.pointA, bearing) >
    AutoMovieCoreFilmTolerance.SITE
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
      contact: AutoMovieCoreQuaternion.rotateVector(
        AutoMovieCoreQuaternion.inverse(foot.worldRotation),
        AutoMovieCoreVector3.subtract(bearing, foot.worldPosition),
      ),
      planted: true,
      ...(seed === null ? {} : { seed }),
    },
  };
}
