import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieMotionHumanScene,
} from "@automovie/interface";

/** The put-down parameters that place a held prop at a deposit. */
export function deposit(
  prop: string,
  hand: AutoMovieHumanSide,
  target: IAutoMovieMotionHumanScene.IDeposit,
): IAutoMovieMotionHumanPutDown.IParams {
  return target.type === "receptacle"
    ? { type: "socket", prop, hand, onto: target.onto }
    : { type: "world", prop, hand, to: target.to };
}
