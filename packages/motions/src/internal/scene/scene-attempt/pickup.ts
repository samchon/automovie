import type { IAutoMovieMotionHumanScene, AutoMovieHumanSide, IAutoMovieMotionHumanPickUp } from "@automovie/interface";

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
