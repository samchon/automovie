import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanGripChain } from "../../compose/internal/humanGripChain";
import { HUMAN_DIGIT_NAMES } from "./HUMAN_DIGIT_NAMES";
import { readHumanDigitNearBody } from "./readHumanDigitNearBody";
import { readHumanDigitPhalanges } from "./readHumanDigitPhalanges";

/*
 * What the digit fit reads of a hand on a posed body (`fitHumanDigits`): its
 * digits' names, the bones of its own hand, how deep its phalanges lie in the
 * body's colliders near it, its phalanges' points and a goal carried from a
 * bone's posed frame into the world.
 *
 * One hand's unchanged phalanx-depth reduction over a caller-owned body
 * placement.
 */
export function readHumanDigitDepth(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  side: AutoMovieHumanSide,
  threshold: number = Infinity,
): number {
  const near: IAutoMovieCurlChainUntilContact.ICollider[] =
    readHumanDigitNearBody(body, bones, placed, side);
  let deepest: number = -Infinity;
  for (const digit of HUMAN_DIGIT_NAMES) {
    const chain: IAutoMovieCurlChainUntilContact.IChain = humanGripChain(
      body,
      side,
      digit,
    );
    const points: IAutoMovieVector3[] = readHumanDigitPhalanges(bones, chain);
    for (const collider of near)
      for (let i: number = 1; i < points.length; i++) {
        deepest = Math.max(
          deepest,
          chain.radii[i - 1]! -
            AutoMovieEnginePhysics.physicalShapeSegmentDistance(
              collider.frame,
              collider.shape,
              points[i - 1]!,
              points[i]!,
            ),
        );
        if (deepest > threshold) return deepest;
      }
  }
  return deepest;
}
