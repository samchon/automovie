import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanShapeFramingSphere } from "./humanShapeFramingSphere";
import { HUMAN_HAND_OWN_BONES } from "./HUMAN_HAND_OWN_BONES";
import type { IHumanBall } from "./IHumanBall";

/*
 * The body's colliders near a hand, in the world: every shape but its own
 * hand's and forearm's whose bounding sphere lies within a hand's length of the
 * hand.
 */
export function readHumanDigitNearBody(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  side: AutoMovieHumanSide,
): IAutoMovieCurlChainUntilContact.ICollider[] {
  const hand: IAutoMovieVector3 = bones.get(`${side}Hand`)!.worldPosition;
  return placed
    .filter(
      (p: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
        !p.bone.startsWith(side) ||
        !(
          HUMAN_HAND_OWN_BONES.test(p.bone.slice(side.length)) ||
          p.bone === `${side}LowerArm`
        ),
    )
    .flatMap(
      (
        p: IAutoMovieMotionHumanColliders.IPlaced,
      ): IAutoMovieCurlChainUntilContact.ICollider[] =>
        p.shapes
          .filter((shape: IAutoMoviePhysicalShape): boolean => {
            const ball: IHumanBall = humanShapeFramingSphere(
              p.pose,
              shape,
            );
            return (
              AutoMovieEngineVector3.length(
                AutoMovieEngineVector3.subtract(ball.centre, hand),
              ) <
              ball.radius + body.measure.hand
            );
          })
          .map(
            (
              shape: IAutoMoviePhysicalShape,
            ): IAutoMovieCurlChainUntilContact.ICollider => ({
              shape,
              frame: p.pose,
            }),
          ),
    );
}
