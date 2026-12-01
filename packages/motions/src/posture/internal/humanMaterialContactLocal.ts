import type { IHumanMaterialContactFace } from "./IHumanMaterialContactFace";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

/*
 * Place a world point in the displayed face's coordinate frame.
 */
export function humanMaterialContactLocal(
  face: IHumanMaterialContactFace,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(face.frame.rotation),
    AutoMovieEngineVector3.subtract(point, face.frame.position),
  );
}
