import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLegChain,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanLegGeometry } from "./prepareHumanLegGeometry";

/*
 * The leg posed from a held branch and swivel, its ankle at a target.
 * Parameter body: The body.
 * Parameter side: The leg.
 * Parameter pelvis: The pelvis's world rotation, the hip joints' frame.
 * Parameter hip: The hip joint, world metres.
 * Parameter target: The ankle's target, world metres.
 * Parameter held: The branch and swivel.
 * Returns: The leg, or null for a degenerate chain.
 */
export function placeHumanLeg(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  pelvis: IAutoMovieQuaternion,
  hip: IAutoMovieVector3,
  target: IAutoMovieVector3,
  held: IAutoMovieMotionHumanLegChain.ISwivel,
): IAutoMovieMotionHumanLegChain.IPosed | null {
  const chain: IAutoMovieHingedChainGeometry = prepareHumanLegGeometry(
    body,
    side,
    pelvis,
    hip,
    target,
  );
  const stops: IAutoMovieHingedArmSwivel.IStop[] | null =
    AutoMovieEngineHingedArmSwivel.branches(chain);
  if (stops === null) return null;
  const theta: number = stops[Math.min(held.branch, stops.length - 1)]!.theta;
  const { upper, lower } = AutoMovieEngineHingedArmSwivel.pose(chain, theta)(held.swivel);
  return placed(chain, upper, lower);
}

/*
 * Actual leg FK shared by ordinary and fixed-source posing.
 */
function placed(
  chain: Omit<IAutoMovieHingedChainGeometry, "target" | "range">,
  upper: IAutoMovieQuaternion,
  lower: IAutoMovieQuaternion,
): IAutoMovieMotionHumanLegChain.IPosed {
  const thigh: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    chain.upper.worldRotation,
    upper,
  );
  const hip: IAutoMovieVector3 = chain.upper.worldPosition;
  const knee: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    hip,
    AutoMovieEngineQuaternion.rotateVector(thigh, chain.midOffset),
  );
  const shank: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.multiply(thigh, chain.midRest),
    lower,
  );
  return {
    hip,
    knee,
    ankle: AutoMovieEngineVector3.add(
      knee,
      AutoMovieEngineQuaternion.rotateVector(shank, chain.endOffset),
    ),
    thigh,
    shank,
  };
}
