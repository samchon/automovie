import {
  AutoMovieEngineBoneIndex,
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
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanLegGeometry } from "./prepareHumanLegGeometry";

/*
 * The branch and swivel of a leg as shown.
 * Parameter body: The body.
 * Parameter side: The leg.
 * Parameter bones: The shown bones, world frame.
 * Returns: The branch and swivel.
 */
export function readHumanLegSwivel(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  bones: IAutoMovieResolvedBones,
): IAutoMovieMotionHumanLegChain.ISwivel {
  const thigh: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[`${side}UpperLeg`]]!;
  const shank: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!;
  const chain: IAutoMovieHingedChainGeometry = prepareHumanLegGeometry(
    body,
    side,
    bones[AutoMovieEngineBoneIndex.hips]!.worldRotation,
    thigh.worldPosition,
    bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!.worldPosition,
  );
  const upper: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(chain.upper.worldRotation),
    thigh.worldRotation,
  );
  const lower: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(
      AutoMovieEngineQuaternion.multiply(thigh.worldRotation, chain.midRest),
    ),
    shank.worldRotation,
  );
  const hinge: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    chain.hinge,
  );
  const theta: number =
    2 *
    Math.atan2(
      lower.x * hinge.x + lower.y * hinge.y + lower.z * hinge.z,
      lower.w,
    );
  const stops: IAutoMovieHingedArmSwivel.IStop[] =
    AutoMovieEngineHingedArmSwivel.branches(chain) ?? [
      { theta, shortfall: 0 },
    ];
  function apart(a: number): number {
    return Math.abs(Math.atan2(Math.sin(a - theta), Math.cos(a - theta)));
  }
  let branch: number = 0;
  stops.forEach((stop: IAutoMovieHingedArmSwivel.IStop, i: number): void => {
    if (apart(stop.theta) < apart(stops[branch]!.theta)) branch = i;
  });
  return {
    branch,
    swivel: AutoMovieEngineHingedArmSwivel.read(chain, upper, theta),
  };
}
