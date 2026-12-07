import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One hip's origin.
 * Parameter side: The side.
 * Returns: The reader of the hip joint from posed bones.
 */
export function prepareHipOf(
  side: AutoMovieHumanSide,
): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 {
  const thigh: "leftUpperLeg" | "rightUpperLeg" = `${side}UpperLeg`;
  const index: number = AutoMovieEngineBoneIndex[thigh];
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => {
    const hip: IAutoMovieResolvedBone | undefined = bones[index];
    if (hip === undefined)
      throw new Error(`The rig lacks ${thigh}, so it has no hip joint`);
    return hip.worldPosition;
  };
}
