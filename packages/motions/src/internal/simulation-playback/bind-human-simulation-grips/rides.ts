import type { IAutoMovieMotionHumanBody, AutoMovieHumanoidBone, IAutoMovieBone } from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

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
    (parent !== null && rides(body, AutoMovieEngineBoneIndex[parent], root))
  );
}
