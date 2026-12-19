import { AutoMovieCoreBoneIndex, AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset } from "../hand-placement/human-hand/prepareOffset";

/** A hand surface's world point on resolved bones under a flat pressing hand. */
export function pressSitesEntryPoint(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  side: AutoMovieHumanSide,
  digit: IAutoMovieMotionHumanHand.DigitSurface,
): IAutoMovieVector3 {
  const hand = bones[
    side === "left"
      ? AutoMovieCoreBoneIndex.leftHand
      : AutoMovieCoreBoneIndex.rightHand
  ]!;
  const point: IAutoMovieVector3 = prepareOffset(
    body,
    side,
    digit,
    "flat",
  )().point;
  return AutoMovieCoreVector3.add(
    hand.worldPosition,
    AutoMovieCoreQuaternion.rotateVector(hand.worldRotation, point),
  );
}
