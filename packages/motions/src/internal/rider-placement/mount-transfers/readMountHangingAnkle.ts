import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/**
 * The height of a seated rider's ankle bone with the leg hanging out of its
 * iron: the thigh rests as the seat holds it and the lower leg hangs plumb
 * from the knee, so the ankle centre, at the lateral malleolus height
 * (`IAutoMovieHumanFootBones`), lies one shank length below the knee.
 * Parameter bones: The seated pose's resolved bones, with both lower legs
 * and feet.
 * Parameter side: The leg's side.
 * Returns: The ankle bone's world height, metres.
 */
export function readMountHangingAnkle(
  bones: IAutoMovieResolvedBones,
  side: AutoMovieHumanSide,
): number {
  const knee: IAutoMovieResolvedBone =
    bones[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftLowerLeg
        : AutoMovieEngineBoneIndex.rightLowerLeg
    ]!;
  const ankle: IAutoMovieResolvedBone =
    bones[
      side === "left" ? AutoMovieEngineBoneIndex.leftFoot : AutoMovieEngineBoneIndex.rightFoot
    ]!;
  const { x, y, z } = knee.worldPosition;
  return (
    y -
    Math.hypot(
      ankle.worldPosition.x - x,
      ankle.worldPosition.y - y,
      ankle.worldPosition.z - z,
    )
  );
}
