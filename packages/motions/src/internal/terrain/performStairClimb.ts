import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanClimbStairs,
  IAutoMovieMotionHumanPartStepClimb,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Climb a flight for as long as its steps take and settle on the last tread. */
export function performStairClimb(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanClimbStairs.IParams>,
): ReturnType<typeof prepare> {
  const { manner, ...flight }: IAutoMovieMotionHumanClimbStairs.IParams =
    context.params;
  const climb: IAutoMovieMotionHumanPartStepClimb<"arrived"> =
    AutoMovieMotionHumanStep.climb({ ...flight, end: "arrived" });
  return prepare(context, {
    timing: {
      phases: [
        {
          name: "climb",
          length: AutoMovieMotionHumanStep.climbing(climb, { end: "arrived" }),
          event: false,
        },
        {
          name: "arrived",
          length: AutoMovieMotionHumanStep.climbing(climb, { start: "arrived" }),
        },
      ],
      manner,
    },
    operands: [climb],
    yields: [
      "head",
      ...(flight.rail?.hand === "left"
        ? []
        : (["leftArm", "leftHand"] as const)),
      ...(flight.rail?.hand === "right"
        ? []
        : (["rightArm", "rightHand"] as const)),
    ],
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<"climb" | "arrived">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<"climb" | "arrived">({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: { require: { base: "standing" } } },
      parts: [{ type: "input", operation: "stepClimb", index: 0 }],
      policy: {
        decisive: "arrived",
        interrupts: defineHumanCuts({
          rows: [
            {
              target: "stand",
              window: { start: "arrived", end: 1 },
              blend: "deliberate",
            },
            {
              target: "walk",
              window: { start: "arrived", end: 1 },
              blend: "deliberate",
            },
          ],
        }),
      },
    }),
  );
