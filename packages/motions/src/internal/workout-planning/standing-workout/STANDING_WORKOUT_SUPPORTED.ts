import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { StandingWorkoutMotion } from "./StandingWorkoutMotion";

/**
 * The planted support bearing the repetition, then any carried load. The load
 * resolves on the original context and publishes only once support succeeds.
 */
export const STANDING_WORKOUT_SUPPORTED: StandingWorkoutMotion = prepareBuiltinMotion<string>(
  () =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "supported", index: 0 },
      base: { type: "input", operation: "support", index: 0 },
      parts: [],
      each: { index: 0, operations: ["custodyCarry"], at: "beforeBase" },
      policy: {},
    }),
);
