import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { StepOverInstant } from "./StepOverInstant";

/** Cross the obstacle on the caller's clock, the crossing alone as the base. */
export const compileStandingStepOver: ReturnType<
  typeof AutoMovieMotionCompiler.human<Exclude<StepOverInstant, "start" | "end">>
> = prepareBuiltinMotion<Exclude<StepOverInstant, "start" | "end">>(
  (): ReturnType<typeof AutoMovieMotionCompiler.human<Exclude<StepOverInstant, "start" | "end">>> =>
    AutoMovieMotionCompiler.human<Exclude<StepOverInstant, "start" | "end">>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "input", operation: "stepOver", index: 0 },
      parts: [],
      policy: {},
    }),
);
