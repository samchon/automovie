import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTargetGrid,
  IAutoMovieMotionHumanTargetGridGrid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFrameLocal } from "../reference-frames/prepareHumanFrameLocal";
import { HUMAN_TARGET_GRID_DISTANCES } from "./HUMAN_TARGET_GRID_DISTANCES";
import { HUMAN_TARGET_GRID_HEIGHTS } from "./HUMAN_TARGET_GRID_HEIGHTS";
import { HUMAN_TARGET_GRID_LATERALS } from "./HUMAN_TARGET_GRID_LATERALS";
import { prepareHumanTargetGridHeight } from "./prepareHumanTargetGridHeight";

/**
 * The names of the place a world point falls in, for the acting side: the
 * nearest `Height`, `Lateral` and `Distance` of the body as it stands in the
 * posture.
 * Parameter body: The body.
 * Parameter side: The acting hand, which the lateral names mirror by.
 * Returns: The reader of the three names, a tie going to the name listed first
 * in its union, from the root and the heading, the root's own height not read,
 * and the point, world metres.
 */
export function prepareHumanTargetGridNearest(
  body: Pick<IAutoMovieMotionHumanBody, "measure">,
  side: AutoMovieHumanSide,
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  point: IAutoMovieVector3,
) => Required<Pick<IAutoMovieMotionHumanTargetGridGrid, "height" | "lateral" | "distance">> {
  const m = body.measure;
  const heightOf: ReturnType<typeof prepareHumanTargetGridHeight> =
    prepareHumanTargetGridHeight(body);
  const heights: readonly ILength<IAutoMovieMotionHumanTargetGrid.Height>[] =
    HUMAN_TARGET_GRID_HEIGHTS.map(
      (name: IAutoMovieMotionHumanTargetGrid.Height) => ({
        name,
        length: heightOf(name) * m.stature,
      }),
    );
  const laterals: readonly ILength<IAutoMovieMotionHumanTargetGrid.Lateral>[] =
    (
      Object.entries(HUMAN_TARGET_GRID_LATERALS) as [
        IAutoMovieMotionHumanTargetGrid.Lateral,
        number,
      ][]
    ).map(([name, length]) => ({ name, length: length * m.shoulderHalfWidth }));
  const distances: readonly ILength<IAutoMovieMotionHumanTargetGrid.Distance>[] =
    (
      Object.entries(HUMAN_TARGET_GRID_DISTANCES) as [
        IAutoMovieMotionHumanTargetGrid.Distance,
        number,
      ][]
    ).map(([name, length]) => ({
      name,
      length: length * (m.upperArm + m.forearm),
    }));
  const outward: number = side === "left" ? 1 : -1;
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    point: IAutoMovieVector3,
  ) => {
    const local: IAutoMovieVector3 = prepareHumanFrameLocal({
      origin: { x: posture.root.x, y: 0, z: posture.root.z },
      yaw: posture.yaw,
    })(point);
    return {
      height: closest(heights, local.y),
      lateral: closest(laterals, outward * local.x),
      distance: closest(distances, local.z),
    };
  };
}

/**
 * A name of the grid with its length, metres.
 */
interface ILength<T extends string> {
  name: T;
  length: number;
}

/**
 * The name whose length is nearest to a value; the first listed wins a tie.
 */
function closest<T extends string>(
  lengths: readonly ILength<T>[],
  value: number,
): T {
  let best: ILength<T> = lengths[0]!;
  for (const length of lengths)
    if (Math.abs(length.length - value) < Math.abs(best.length - value))
      best = length;
  return best.name;
}
