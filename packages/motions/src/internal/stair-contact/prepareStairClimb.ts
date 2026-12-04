import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanDefaults,
} from "../../authoring/AutoMovieMotionHumanDefaults";
import { climbStairsStepTiming } from "./climbStairsStepTiming";
import {
  AutoMovieMotionHumanVariation,
} from "../../authoring/AutoMovieMotionHumanVariation";
import type { IHumanPlan } from "../../compose/prepared/IHumanPlan";
import { planHumanClimb } from "./planHumanClimb";
import { prepareHumanPlan } from "../../compose/prepared/prepareHumanPlan";

/** Prepare the climb using one duration draw per step, in step order. */
export function prepareStairClimb<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IClimb<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  function read(key: IAutoMovieMotionHumanDefault.Key): IAutoMovieMotionHumanDefault.INumbered {
    return AutoMovieMotionHumanDefaults.number(context, { key });
  }
  const clearance: IAutoMovieMotionHumanDefault.INumbered =
    read("stairs.clearance");
  const edge: IAutoMovieMotionHumanDefault.INumbered = read("stairs.edge");
  const swing: IAutoMovieMotionHumanDefault.INumbered =
    read("stairs.swingShare");
  const lean: IAutoMovieMotionHumanDefault.INumbered = read("stairs.lean");
  const settle: IAutoMovieMotionHumanDefault.INumbered =
    read("stairs.settle");
  const start: IAutoMovieMotionHumanDefault.INumbered = read("stairs.start");
  // Each step's own time, drawn step by step around the cadence's.
  const durations: IAutoMovieMotionHumanVariation.IQuantified[] = Array.from(
    { length: climbStairsStepTiming(context.body, props).steps },
    (_: unknown, j: number): IAutoMovieMotionHumanVariation.IQuantified =>
      AutoMovieMotionHumanVariation.quantity(context, {
        range: STAIR_STEP,
        repeat: j,
      }),
  );
  const plan: IHumanPlan = planHumanClimb(context, props, {
    clearance: clearance.value,
    edge: edge.value,
    swing: swing.value,
    lean: lean.value,
    start: start.value,
    durations: durations.map(
      (d: IAutoMovieMotionHumanVariation.IQuantified): number => d.value,
    ),
  });
  return prepareHumanPlan(
    {
      ...plan,
      variations: durations.map(
        (
          d: IAutoMovieMotionHumanVariation.IQuantified,
        ): IAutoMovieMotionHumanVariation.IUse => d.use,
      ),
      defaults: [
        clearance.use,
        edge.use,
        swing.use,
        ...(props.direction === "down" ? [] : [lean.use]),
        settle.use,
        ...(props.start === undefined ? [start.use] : []),
      ],
    },
    {
      name: "climb",
      channels: [
        "root",
        "trunk",
        "leftLeg",
        "rightLeg",
        "leftArm",
        "rightArm",
        ...(props.rail === undefined
          ? []
          : [
              props.rail.hand === "left"
                ? ("leftHand" as const)
                : ("rightHand" as const),
            ]),
      ],
      start: 0,
      end: plan.end,
    },
  );
}

/** Relative stair-step durations, with skill-dependent scatter. */
const STAIR_STEP: IAutoMovieMotionHumanVariation.IRange = {
  key: "stairs.step",
  novice: 1,
  elite: 1,
  unit: "",
  source: {
    type: "provisional",
    missing:
      "the step-to-step variability of stair stepping time by skill; level walking's stride time varies by a few per cent (Hausdorff 2005)",
  },
  axis: "timing",
  scatter: [0.06, 0.03],
  style: 0,
};
