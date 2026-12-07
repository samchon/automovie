import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanDefaults,
} from "../../authoring/AutoMovieMotionHumanDefaults";
import { climbStairsStepTiming } from "./climbStairsStepTiming";

/** Measure the flight and its final settle in seconds. */
export function measureStairClimb(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IClimbing,
): IAutoMovieMotionHumanStep.IClimbed {
  const timed: { steps: number; period: number } = climbStairsStepTiming(
    context.body,
    props,
  );
  const settle: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "stairs.settle",
  }).value;
  return {
    steps: timed.steps,
    duration: timed.steps * timed.period,
    settle: settle * timed.period,
  };
}
