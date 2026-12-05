import type { AutoMovieHumanSide, IAutoMovieMotionHumanScene, IAutoMovieMotionHumanPutDown } from "@automovie/interface";

export function deposit(
  prop: string,
  hand: AutoMovieHumanSide,
  target: IAutoMovieMotionHumanScene.IDeposit,
): IAutoMovieMotionHumanPutDown.IParams {
  return target.type === "receptacle"
    ? { type: "socket", prop, hand, onto: target.onto }
    : { type: "world", prop, hand, to: target.to };
}
