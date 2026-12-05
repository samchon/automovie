import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRepeat,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanRepeatedArm } from "./prepareHumanRepeatedArm";
import { prepareHumanRepeatedJoints } from "./prepareHumanRepeatedJoints";

/** Dispatch an authored repeat window after resolving its phase bounds. */
export function prepareHumanRepeatedStroke<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanRepeat.IOf<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const begins: number = props.phases.time(props.start);
  const ends: number = props.phases.time(props.end);
  if (!(ends > begins))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "end",
      value: props.end,
      reason: "a repeated stroke's last cycle ends after its first begins",
      fix: "name an end instant after the start instant",
    });
  if (props.stroke.type === "joint")
    return prepareHumanRepeatedJoints(context, props, begins, ends);
  return prepareHumanRepeatedArm(context, props, begins, ends);
}
