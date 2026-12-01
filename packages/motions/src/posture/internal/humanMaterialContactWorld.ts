import type { IHumanMaterialContactFace } from "./IHumanMaterialContactFace";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";

/*
 * Place a local point on a displayed face.
 */
export function humanMaterialContactWorld(
  face: IHumanMaterialContactFace,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    face.frame.position,
    AutoMovieEngineQuaternion.rotateVector(face.frame.rotation, point),
  );
}
