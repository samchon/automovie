import type {
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanSword,
} from "@automovie/interface";

/** The held weapon's line from its grip to its point, and the edge beside it. */
export function bladeAxis(
  wield: IAutoMovieMotionHumanSword.IWield,
): IAutoMovieMotionHumanEffector.IAxis {
  return {
    from: "grip",
    to: wield.tip ?? "point",
    edge: wield.edge ?? "edge",
  };
}
