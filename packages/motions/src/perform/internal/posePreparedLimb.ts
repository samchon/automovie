import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
} from "@automovie/interface";

/*
 * A limb's root and mid rotations at a swivel, degrees, on the branch given,
 * else on the bend branch that comes nearest the target inside the hinge's
 * range, the earlier of two as near; at rest for a target on its root.
 */
export function posePreparedLimb(
  chain: IAutoMovieHingedChainGeometry,
  swivel: number,
  branch?: number,
): IAutoMovieHingedArmSwivel.IPoseResultShape {
  const stops: readonly IAutoMovieHingedArmSwivel.IStop[] | null =
    AutoMovieEngineHingedArmSwivel.branches(chain);
  if (stops === null)
    return {
      upper: AutoMovieEngineQuaternion.identity(),
      lower: AutoMovieEngineQuaternion.identity(),
    };
  const first: IAutoMovieHingedArmSwivel.IStop = stops[0]!;
  const second: IAutoMovieHingedArmSwivel.IStop = stops[stops.length - 1]!;
  return AutoMovieEngineHingedArmSwivel.pose(
    chain,
    branch !== undefined
      ? (stops[branch] ?? first).theta
      : second.shortfall < first.shortfall
        ? second.theta
        : first.theta,
  )(swivel);
}
