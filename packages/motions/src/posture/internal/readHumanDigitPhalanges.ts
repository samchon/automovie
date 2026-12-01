import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A digit's phalanges as the points of its joints and its tip, world metres, on
 * posed bones.
 */
export function readHumanDigitPhalanges(
  bones: IAutoMovieResolvedBones,
  chain: IAutoMovieCurlChainUntilContact.IChain,
): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = chain.bones.map(
    (b: AutoMovieHumanoidBone): IAutoMovieVector3 =>
      bones[AutoMovieEngineBoneIndex[b]]!.worldPosition,
  );
  const last: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[chain.bones.at(-1)!]]!;
  points.push(
    AutoMovieEngineVector3.add(
      last.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(last.worldRotation, chain.tip),
    ),
  );
  return points;
}
