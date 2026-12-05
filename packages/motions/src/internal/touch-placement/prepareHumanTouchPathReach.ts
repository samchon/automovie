import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTouchPathElbowOf } from "./prepareHumanTouchPathElbowOf";

/**
 * The direction a hand that continues its forearm onto a place points: from
 * the elbow to the place, as a saluting hand runs straight from the forearm
 * to the brow. Unlike `lay`, the direction is not laid across the region; the
 * hand meets the place end on.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter elbow: Where the elbow is read: hanging (`natural`) or `level` with
 * the shoulder; hanging when absent.
 * Returns: The reader of the unit direction, straight up when the place is on
 * the elbow, from the posture so far, the place, world, and the elbow's place,
 * world, when it has been solved; read from the body's measures when absent.
 */
export function prepareHumanTouchPathReach(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  elbow: "natural" | "level" = "natural",
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  point: IAutoMovieVector3,
  from?: IAutoMovieVector3,
) => IAutoMovieVector3 {
  const elbowOf: ReturnType<typeof prepareHumanTouchPathElbowOf> =
    prepareHumanTouchPathElbowOf(body, side, elbow);
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    point: IAutoMovieVector3,
    from?: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const way: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point,
      from ?? elbowOf(posture),
    );
    return AutoMovieEngineVector3.length(way) > 1e-9
      ? AutoMovieEngineVector3.normalize(way)
      : { x: 0, y: 1, z: 0 };
  };
}
