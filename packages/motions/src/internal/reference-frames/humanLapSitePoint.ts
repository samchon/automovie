import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Place a thigh's local site on its displayed bone. */
export function humanLapSitePoint(
  point: IAutoMovieVector3,
  bone: IAutoMovieResolvedBone,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.add(
    bone.worldPosition,
    AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, point),
  );
}
