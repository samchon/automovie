import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMoviePrepareChainConstants,
} from "@automovie/interface";

/** Use the same leg offsets as playback. Body measurements average both sides. */
export function readHumanLegLengths(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): { thigh: number; shank: number } {
  const chain: IAutoMoviePrepareChainConstants.IConstants = body.chains[`${side}Leg`]!;
  return {
    thigh: AutoMovieCoreVector3.length(chain.lowerOffset),
    shank: AutoMovieCoreVector3.length(chain.effectorOffset),
  };
}
