import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanCatchObject,
} from "@automovie/interface";

/**
 * Read the receiving hands reserved by the staged catch: the named hand of a
 * one-handed catch, else the hand the caller resolved for the performer, else
 * both when the caller has no performer to read (a law's declaration, which
 * then leaves both hands out of what the ball meets).
 */
export function stageCatchHands(
  params: IAutoMovieMotionHumanCatchObject.IStageParams,
  dominant?: AutoMovieHumanSide,
): readonly AutoMovieHumanSide[] {
  if (params.hands !== "one") return ["left", "right"];
  const hand: AutoMovieHumanSide | undefined = params.hand ?? dominant;
  return hand === undefined ? ["left", "right"] : [hand];
}
