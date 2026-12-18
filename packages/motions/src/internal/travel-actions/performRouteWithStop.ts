import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanLocomotion } from "../../templates/locomotion/walking/AutoMovieMotionHumanLocomotion";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { TRAVEL_STAND_AT_END } from "./TRAVEL_STAND_AT_END";

/** Travel to the stop, stand on it until `resume` and travel on. */
export function performRouteWithStop(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.IRouteWithStop>,
): ReturnType<typeof prepare> {
  const {
    stop,
    firstSeconds,
    secondSeconds,
    ...route
  }: AutoMovieMotionHumanLocomotion.IRouteWithStop = context.params;
  return prepare(context, {
    timing: {
      phases: [
        { name: "first", length: firstSeconds, fixed: true, event: false },
        { name: "resume", length: secondSeconds, fixed: true },
      ],
    },
    operands: [
      AutoMovieMotionHumanBase.travel<"start" | "end" | "resume">({
        ...route,
        start: "start",
        end: "end",
        pass: { target: stop, time: "resume" },
      }),
    ],
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<"first" | "resume">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<"first" | "resume">({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "travel", index: 0 },
      parts: [],
      policy: { decisive: "arrive", interrupts: TRAVEL_STAND_AT_END },
    }),
  );
