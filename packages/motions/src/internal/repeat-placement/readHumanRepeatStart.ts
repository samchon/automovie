import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRepeat,
} from "@automovie/interface";
import { AutoMovieMotionHumanTrace } from "../../authoring/AutoMovieMotionHumanTrace";
import { humanStrokeMeetingFrame } from "../../compose/internal/humanStrokeMeetingFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Read the starting frame of the repeated stroke. */
export function readHumanRepeatStart(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanRepeat.IStart,
): IAutoMovieMotionFrameTarget {
  const stroke: IAutoMovieMotionHumanRepeat.IStroke = props.stroke;
  switch (stroke.type) {
    case "between":
      return stroke.from.target;
    case "slide":
    case "pivot":
      return stroke.goal;
    case "trace":
      return AutoMovieMotionHumanTrace.start(context, {
        path: stroke.path,
        frame: stroke.frame,
      });
    case "meeting":
      return {
        type: "world",
        transform: humanStrokeMeetingFrame(context, stroke),
      };
    case "twist":
    case "aim":
    case "joint":
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "stroke",
        value: stroke.type,
        reason: `a ${stroke.type} stroke starts wherever the hand or the joint already is`,
        fix: "approach the goal the hand holds the tool at instead",
      });
  }
}
