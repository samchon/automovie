import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchEffectorWeights,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { prepareHumanTouchEffectorAxis } from "./prepareHumanTouchEffectorAxis";
import { prepareHumanTouchEffectorDirection } from "./prepareHumanTouchEffectorDirection";

/**
 * The effector's point relative to the wrist joint and its facing and along
 * directions, all in the hand's rest frame.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: The reader of an effector's point, metres, and two unit directions.
 */
export function prepareHumanTouchEffectorLocal(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
) => IAutoMovieMotionHumanTouchEffector.ILocalResult {
  const hand: number = body.measure.hand;
  const axisOf: ReturnType<typeof prepareHumanTouchEffectorAxis> =
    prepareHumanTouchEffectorAxis(side);
  const directionOf: ReturnType<typeof prepareHumanTouchEffectorDirection> =
    prepareHumanTouchEffectorDirection(side);
  return (
    effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  ): IAutoMovieMotionHumanTouchEffector.ILocalResult => {
    const surface: IAutoMovieMotionHumanHand.IFrame = humanHandPrepareOffset(
      body,
      side,
      effector.surface,
      effector.shape,
    )(effector.curl ?? 0);
    let point: IAutoMovieVector3 = surface.point;
    for (const [name, share] of Object.entries(effector.tool ?? {}) as [
      keyof IAutoMovieMotionHumanTouchEffectorWeights,
      number,
    ][])
      point = AutoMovieEngineVector3.add(
        point,
        AutoMovieEngineVector3.scale(axisOf(name), share * hand),
      );
    return {
      point,
      normal:
        effector.facing === undefined
          ? surface.normal
          : requireHumanValidation(directionOf(effector.facing)),
      forward:
        effector.along === undefined
          ? surface.forward
          : requireHumanValidation(directionOf(effector.along)),
    };
  };
}
