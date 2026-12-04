import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionHumanRepeatTrace,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanDefaults,
} from "../../authoring/AutoMovieMotionHumanDefaults";
import { prepareHumanFrame } from "../../authoring/internal/prepareHumanFrame";
import { humanStrokeFramed } from "../../compose/internal/humanStrokeFramed";
import { humanStrokeSide } from "../../compose/internal/humanStrokeSide";
import { humanStrokeTraceCycle } from "../../compose/internal/humanStrokeTraceCycle";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitHumanRepeatCount } from "./admitHumanRepeatCount";

/** Read the duration of the repeated stroke in seconds. */
export function readHumanRepeatLength(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanRepeat.ILength,
): number {
  admitHumanRepeatCount(props.count);
  if (props.cycleSeconds !== undefined)
    return props.count * props.cycleSeconds;
  const speed: number =
    props.speed ??
    (AutoMovieMotionHumanDefaults.value(context, { key: "repeat.speed" })
      .value as number);
  if (!(speed > 0))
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

/*
 * The one-way distance a stroke's effector travels, metres.
 */
function excursion(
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
