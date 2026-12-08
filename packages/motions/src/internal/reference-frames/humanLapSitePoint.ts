import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Place a thigh's local site on its displayed bone. */
export function humanLapSitePoint(point: IAutoMovieVector3, bone: IAutoMovieResolvedBone): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    bone.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, point),
  );
}
