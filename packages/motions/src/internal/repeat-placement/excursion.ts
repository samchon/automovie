import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionHumanRepeatTrace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { humanStrokeFramed } from "./humanStrokeFramed";
import { humanStrokeSide } from "./humanStrokeSide";

/**
 * The one-way distance a stroke's effector travels, metres.
 */
export function excursion(
  context: IAutoMovieMotionHumanActionContext,
  stroke: Exclude<
    IAutoMovieMotionHumanRepeat.IStroke,
    IAutoMovieMotionHumanRepeatTrace
  >,
  effector: IAutoMovieMotionHumanRepeat.ILength["effector"],
): number {
  function at(target: IAutoMovieMotionFrameTarget): IAutoMovieVector3 {
    return prepareHumanFrame(context, target)().at(0).position;
  }
  switch (stroke.type) {
    case "between":
      return AutoMovieEngineVector3.distance(
        at(stroke.from.target),
        at(stroke.to.target),
      );
    case "slide":
      return stroke.travel;
    case "pivot": {
      const side: AutoMovieHumanSide = humanStrokeSide(
        context,
        stroke,
        effector,
      );
      const point: IAutoMovieVector3 = at(
        humanStrokeFramed(context, effector!),
      );
      const joint: IAutoMovieVector3 = at({
        type: "link",
        link:
          side === "left"
            ? stroke.about === "wrist"
              ? "leftHand"
              : "leftLowerArm"
            : stroke.about === "wrist"
              ? "rightHand"
              : "rightLowerArm",
      });
      return (
        ((Math.abs(stroke.angle) * Math.PI) / 180) *
        AutoMovieEngineVector3.distance(point, joint)
      );
    }
    case "meeting":
      return Math.abs(stroke.amplitude);
    case "twist":
    case "aim":
    case "joint":
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "stroke",
        value: stroke.type,
        reason: `a ${stroke.type} stroke turns without travelling a distance to pace`,
        fix: "give the window's seconds outright",
      });
  }
}
