import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import type { AutoMovieMotionHumanLocomotion } from "../../templates/locomotion/walking/AutoMovieMotionHumanLocomotion";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { TRAVEL_STAND_AT_END } from "./TRAVEL_STAND_AT_END";

/** Step sideways with the nearer foot and let the other follow. */
export function performSideShuffle(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.ISideShuffle>,
): ReturnType<typeof prepare> {
  const {
    travel,
    leadSeconds,
    followSeconds,
    hold,
  }: AutoMovieMotionHumanLocomotion.ISideShuffle = context.params;
  return prepare(context, {
    timing: {
      phases: [
        { name: "lead", length: leadSeconds, fixed: true, event: false },
        { name: "follow", length: followSeconds, fixed: true },
        { name: "hold", length: hold ?? 0, fixed: true, event: false },
      ],
    },
    operands: [
      AutoMovieMotionHumanStep.shuffle<"start" | "follow" | "hold">({
        travel,
        start: "start",
        end: "follow",
        follow: { type: "step", start: "follow", end: "hold" },
      }),
    ],
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<"lead" | "follow" | "hold">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<"lead" | "follow" | "hold">({
      type: "human",
      timing: { type: "input" },
      base: {
        type: "entered",
        props: { require: { base: "standing", planted: ["left", "right"] } },
      },
      parts: [{ type: "input", operation: "stepShuffle", index: 0 }],
      policy: { decisive: "step1", interrupts: TRAVEL_STAND_AT_END },
    }),
  );
