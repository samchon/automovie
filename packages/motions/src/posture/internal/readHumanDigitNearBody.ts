import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanShapeFramingSphere } from "./humanShapeFramingSphere";
import { HUMAN_HAND_OWN_BONES } from "./HUMAN_HAND_OWN_BONES";
import type { IHumanBall } from "./IHumanBall";

/*
 * The body's colliders near a hand, in the world: every shape but its own
 * hand's and forearm's whose bounding sphere lies within a hand's length of the
 * hand.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter segments: The body's segments, in the order each placement of them
 * has.
 * Returns: The reader of the colliders from the posed bones and the placement.
 */
export function prepareReadHumanDigitNearBody(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  segments: readonly Pick<
    IAutoMovieMotionHumanColliders.ISegment,
    "bone" | "shapes"
  >[],
): (
  bones: IAutoMovieResolvedBones,
  placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
) => IAutoMovieCurlChainUntilContact.ICollider[] {
  const wrist: number = AutoMovieEngineBoneIndex[`${side}Hand`];
  const measure: number = body.measure.hand;
  const others = segments.map(({ bone, shapes }) =>
    !bone.startsWith(side) ||
    !(
      HUMAN_HAND_OWN_BONES.test(bone.slice(side.length)) ||
      bone === `${side}LowerArm`
    )
      ? shapes.map((shape: IAutoMoviePhysicalShape) => ({
          shape,
          sphere: prepareHumanShapeFramingSphere(shape),
        }))
      : [],
  );
  return (
    bones: IAutoMovieResolvedBones,
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  ): IAutoMovieCurlChainUntilContact.ICollider[] => {
    const hand: IAutoMovieVector3 = bones[wrist]!.worldPosition;
    return placed.flatMap(
      ({ pose }, s): IAutoMovieCurlChainUntilContact.ICollider[] =>
        others[s]!.flatMap(
          ({ shape, sphere }): IAutoMovieCurlChainUntilContact.ICollider[] => {
            const ball: IHumanBall = sphere(pose);
            return AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(ball.centre, hand),
            ) <
              ball.radius + measure
              ? [{ shape, frame: pose }]
              : [];
          },
        ),
    );
  };
}
