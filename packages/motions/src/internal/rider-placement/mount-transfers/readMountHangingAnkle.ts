import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The height of a seated rider's ankle bone with the leg hanging out of its
 * iron: the thigh rests as the seat holds it and the lower leg hangs plumb
 * from the knee, so the ankle centre, at the lateral malleolus height
 * (`IAutoMovieHumanFootBones`), lies one shank length below the knee.
 *
 * When a rest tread position is supplied and the hip bone is present, a thigh
 * hanging straight down inside the mount's barrel cannot drop further than the
 * straddle from the hip out to the tread's horizontal position allows: the knee
 * stands at least `hip.y - sqrt(max(0, thigh^2 - horiz^2))` high, so the
 * leather is sized to the straddled leg rather than an unstraddled vertical
 * drop through the barrel.
 * Parameter bones: The seated pose's resolved bones, with both lower legs
 * and feet (and upper legs when straddling a tread).
 * Parameter side: The leg's side.
 * Parameter tread: Optional rest tread position the thigh straddles out to,
 * world metres.
 * Returns: The ankle bone's world height, metres.
 */
export function readMountHangingAnkle(
  bones: IAutoMovieResolvedBones,
  side: AutoMovieHumanSide,
  tread?: IAutoMovieVector3,
): number {
  const knee: IAutoMovieResolvedBone =
    bones[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftLowerLeg
        : AutoMovieEngineBoneIndex.rightLowerLeg
    ]!;
  const ankle: IAutoMovieResolvedBone =
    bones[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftFoot
        : AutoMovieEngineBoneIndex.rightFoot
    ]!;
  const { x, y, z } = knee.worldPosition;
  const shank: number = Math.hypot(
    ankle.worldPosition.x - x,
    ankle.worldPosition.y - y,
    ankle.worldPosition.z - z,
  );
  let kneeY: number = y;
  if (tread !== undefined) {
    const hip: IAutoMovieResolvedBone | undefined =
      bones[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftUpperLeg
          : AutoMovieEngineBoneIndex.rightUpperLeg
      ];
    if (hip !== undefined) {
      const thigh: number = Math.hypot(
        x - hip.worldPosition.x,
        y - hip.worldPosition.y,
        z - hip.worldPosition.z,
      );
      const horiz: number = Math.hypot(
        tread.x - hip.worldPosition.x,
        tread.z - hip.worldPosition.z,
      );
      const straddledKneeY: number =
        hip.worldPosition.y - Math.sqrt(Math.max(0, thigh * thigh - horiz * horiz));
      if (straddledKneeY > kneeY) kneeY = straddledKneeY;
    }
  }
  return kneeY - shank;
}
