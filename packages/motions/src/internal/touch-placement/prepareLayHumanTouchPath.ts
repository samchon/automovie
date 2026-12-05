import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTouchPathElbowOf } from "./prepareHumanTouchPathElbowOf";

/*
 * The direction a hand lies on a surface region when the arm chooses it
 * (`lay`), and the direction a hand that continues its forearm points at a
 * place (`reach`). Read by the touch stroke (`AutoMovieMotionHumanTouch`),
 * whose transport is a joint-space carry and so needs no path of its own.
 */

/**
 * The direction an effector's along axis lies on a region when the arm
 * chooses it: from the elbow to the place, across the region's normal. The
 * hand then continues the forearm that reaches the place, so a palm on the
 * performer's own belly lies across it and one on a thigh points down it. The
 * elbow is read hanging under the shoulder, or, for an arm held level, out to
 * the side at the shoulder's height, so a saluting hand continues a forearm
 * that rises to the brow from there.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter elbow: Where the elbow is read: hanging (`natural`) or `level` with
 * the shoulder; hanging when absent.
 * Returns: The unit direction on the posture so far, at the region's world
 * point and unit normal, or the fallback when the elbow's direction runs
 * along the normal.
 */
export function prepareLayHumanTouchPath(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  elbow: "natural" | "level" = "natural",
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  fallback: IAutoMovieVector3,
) => IAutoMovieVector3 {
  const elbowOf: (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  ) => IAutoMovieVector3 = prepareHumanTouchPathElbowOf(body, side, elbow);
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    point: IAutoMovieVector3,
    normal: IAutoMovieVector3,
    fallback: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const way: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point,
      elbowOf(posture),
    );
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      way,
      AutoMovieEngineVector3.scale(
        normal,
        AutoMovieEngineVector3.dot(way, normal),
      ),
    );
    return AutoMovieEngineVector3.length(across) >
      0.3 * AutoMovieEngineVector3.length(way)
      ? AutoMovieEngineVector3.normalize(across)
      : fallback;
  };
}
