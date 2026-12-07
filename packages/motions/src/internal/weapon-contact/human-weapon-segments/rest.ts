import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Where a bone rests in its parent's frame.
 */
export function rest(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): IAutoMovieVector3 {
  return body.bones[AutoMovieEngineBoneIndex[bone]]!.rest.translation;
}
