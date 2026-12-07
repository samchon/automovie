import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRepeat,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitHumanRepeatCount } from "./admitHumanRepeatCount";
import { excursion } from "./excursion";
import { humanStrokeTraceCycle } from "./humanStrokeTraceCycle";

/** Read the duration of the repeated stroke in seconds. */
export function readHumanRepeatLength(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanRepeat.ILength,
): number {
  admitHumanRepeatCount(props.count);
  if (props.cycleSeconds !== undefined) return props.count * props.cycleSeconds;
  const speed: number =
    props.speed ??
    (AutoMovieMotionHumanDefaults.value(context, { key: "repeat.speed" })
      .value as number);
  if (speed <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "speed",
      value: speed,
      reason: "a stroke paced at no speed never ends",
      fix: "give a positive pace in metres per second",
    });
  // A trace runs its closed path once per cycle, not out and back.
  if (props.stroke.type === "trace")
    return props.count * humanStrokeTraceCycle(context, props.stroke, speed);
  return (
    (props.count * 2 * excursion(context, props.stroke, props.effector)) /
    speed
  );
}
