import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStretch,
} from "@automovie/interface";

import type { IStretchHoldClockCompressed } from "./IStretchHoldClockCompressed";
import { stretchHoldClockCompress } from "./stretchHoldClockCompress";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { stretchHoldInputs } from "./stretchHoldInputs";

/**
 * Issue an ordinary plan and its bounded internal phase clock for a bare
 * standing stretch.
 */
export function planStretchHoldClock(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams>,
  clock: IAutoMovieMotionClock,
  build: (
    clock: IAutoMovieMotionClock,
    prepared: boolean,
  ) => IAutoMovieMotionHumanActionPlan,
): IAutoMovieMotionHumanActionPlan {
  const original: IAutoMovieMotionHumanActionPlan = build(clock, false);
  const held: IStretchHoldClockCompressed | undefined = stretchHoldClockCompress(
    clock,
    HUMAN_ARM_TRAJECTORY_STEP,
  );
  if (held === undefined) return original;
  if (!stretchHoldInputs(context) || context.params.kind === "neckSide")
    return original;
  const { start, end, collapse }: IStretchHoldClockCompressed = held;
  const compact: IAutoMovieMotionHumanActionPlan = build(held.clock, true);
  const actual: IAutoMovieMotionHumanActionPlan["posture"] = original.posture;
  return {
    ...original,
    // A raw read without an outside solver sees this law's unlayered posture,
    // the compact plan over the collapsed hold. A projected read sees the
    // original plan. The display separately proves the absence of interacting
    // motion layers.
    posture: (t, projection, evaluation) =>
      projection === undefined
        ? compact.posture(collapse(t), projection, evaluation)
        : actual(t, projection, evaluation),
    still: { start, end },
  };
}
