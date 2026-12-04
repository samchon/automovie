import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStretch,
} from "@automovie/interface";

import type { IStretchHoldClockCompressed } from "./IStretchHoldClockCompressed";
import { stretchHoldClockCompress } from "./stretchHoldClockCompress";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../../compose/internal/HUMAN_ARM_TRAJECTORY_STEP";
import { stretchHoldInputs } from "./stretchHoldInputs";

/**
 * Issue an ordinary plan and its bounded internal phase clock for a bare
 * standing stretch.
 */
export function planStretchHoldClock(
  context: Context,
  clock: IAutoMovieMotionClock,
  build: Build,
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
  const actual: Reader = original.posture;
  const hold: Reader = (t, projection, evaluation) =>
    projection !== undefined && projection !== context.body.projection
      ? actual(t, projection, evaluation)
      : compact.posture(collapse(t), projection, evaluation);

  // A raw read without an outside solver sees this law's unlayered posture.
  // The display separately proves the absence of interacting motion layers.
  const raw: Reader = (t, projection, evaluation) =>
    projection === undefined
      ? hold(t, projection, evaluation)
      : actual(t, projection, evaluation);
  const planned: IAutoMovieMotionHumanActionPlan = {
    ...original,
    posture: raw,
  };
  const window: NonNullable<IAutoMovieMotionHumanActionPlan["still"]> = {
    start,
    end,
  };
  Object.defineProperty(planned, "still", {
    configurable: true,
    get: (): IAutoMovieMotionHumanActionPlan["still"] =>
      planned.posture === raw ? window : undefined,
    set: (value: IAutoMovieMotionHumanActionPlan["still"]): void => {
      Object.defineProperty(planned, "still", {
        configurable: true,
        enumerable: true,
        writable: true,
        value,
      });
    },
  });
  return planned;
}

type Reader = IAutoMovieMotionHumanActionPlan["posture"];

type Build = (
  clock: IAutoMovieMotionClock,
  prepared: boolean,
) => IAutoMovieMotionHumanActionPlan;

type Context =
  IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams>;
