import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/**
 * Where a bone rests in its parent's frame.
 */
export function rest(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): IAutoMovieVector3 {
  return body.bones[AutoMovieEngineBoneIndex[bone]]!.rest.translation;
}
