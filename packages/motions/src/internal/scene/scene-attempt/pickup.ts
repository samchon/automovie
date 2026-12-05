import type { IAutoMovieMotionHumanScene, AutoMovieHumanSide, IAutoMovieMotionHumanPickUp } from "@automovie/interface";

/** The pick-up parameters of a reach target for one hand. */
export function pickup(
  target: IAutoMovieMotionHumanScene.IReachTarget,
  hand: AutoMovieHumanSide,
): IAutoMovieMotionHumanPickUp.IParams {
  return {
    prop: target.prop,
    handle: target.handle,
    hand,
    ...(target.lift === undefined ? {} : { lift: target.lift }),
  };
}
