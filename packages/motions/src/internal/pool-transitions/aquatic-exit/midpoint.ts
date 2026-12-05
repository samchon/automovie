import { AutoMovieEngineVector3, AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieResolvedBones, IAutoMovieVector3 } from "@automovie/interface";

/**
 * The midpoint of two feet, world metres.
 */
export function midpoint(feet: IAutoMovieResolvedBones): IAutoMovieVector3 {
  return AutoMovieEngineVector3.prepareLerp(
    feet[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition,
    feet[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition,
  )(0.5);
}
