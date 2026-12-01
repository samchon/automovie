import type { AutoMovieHumanSide, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanFoot, IAutoMovieVector3 } from "@automovie/interface";
import { prepareHumanFootOffset } from "./prepareHumanFootOffset";
import { prepareHumanFootHeightHeight } from "./prepareHumanFootHeightHeight";

/*
 * Bind unchanged body/socket geometry once; each actual toe angle creates one
 * exact local offset and a height reader for that angle's placement trials.
 * Release the angle reader with its synchronous query and the fixed reader
 * with its swing/action. Neither reader retains a queried placement or
 * history.
 */
export function prepareHumanArticulatedFootHeight(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  point: PrepareHumanFootHeightArticulatedPoint,
): (toes: number) => (foot: IAutoMovieMotionHumanFoot.IPlacement) => number {
  const offset: (toes: number) => IAutoMovieVector3 =
    prepareHumanFootOffset(body, side, point);
  return (
    toes: number,
  ): ((foot: IAutoMovieMotionHumanFoot.IPlacement) => number) => {
    const local: IAutoMovieVector3 = offset(toes);
    return (foot: IAutoMovieMotionHumanFoot.IPlacement): number =>
      prepareHumanFootHeightHeight(local, foot);
  };
}

type PrepareHumanFootHeightArticulatedPoint =
  | "heel"
  | "ball"
  | "toe"
  | "sole"
  | "mtp";
