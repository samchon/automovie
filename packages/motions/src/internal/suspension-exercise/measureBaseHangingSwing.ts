import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { prepareBaseHangingSwingPlan } from "./prepareBaseHangingSwingPlan";

/** Measure a rigid body's pendulum about a fixed line through its entry grips. */
export function measureBaseHangingSwing(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureSwing,
): IAutoMovieMotionHumanBase.ISwingMeasure {
  return readHumanValidation(context, () =>
    prepareBaseHangingSwingPlan(context, props, 0).measure,
  );
}
