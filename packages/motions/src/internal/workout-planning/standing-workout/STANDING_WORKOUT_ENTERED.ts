import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { StandingWorkoutMotion } from "./StandingWorkoutMotion";

/** The entered stance with the upper body repeating, then any carried load. */
export const STANDING_WORKOUT_ENTERED: StandingWorkoutMotion = prepareBuiltinMotion<string>(
  () =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "poseKeys", index: 0 }],
      each: { index: 0, operations: ["custodyCarry"], at: "beforeBase" },
      policy: {},
    }),
);
