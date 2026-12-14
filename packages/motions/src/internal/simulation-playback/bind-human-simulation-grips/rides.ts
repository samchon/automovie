import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/**
 * Whether a bone is another one or lies below it.
 */
export function rides(
  body: IAutoMovieMotionHumanBody,
  index: number,
  root: AutoMovieHumanoidBone,
): boolean {
  const { bone, parent }: IAutoMovieBone = body.bones[index]!;
  return (
    bone === root ||
    (parent !== null && rides(body, AutoMovieCoreBoneIndex[parent], root))
  );
}
