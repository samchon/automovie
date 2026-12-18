import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { STEP_OVER_CUTS } from "./STEP_OVER_CUTS";

/** Step over an obstacle, open to a stand or a walk once the trail foot lands. */
export const STANDING_STEP_OVER: ReturnType<
  typeof AutoMovieMotionCompiler.human<
    "prepare" | "leadToeOff" | "leadContact" | "trailToeOff" | "trailContact"
  >
> = prepareBuiltinMotion<
  "prepare" | "leadToeOff" | "leadContact" | "trailToeOff" | "trailContact"
>(() =>
  AutoMovieMotionCompiler.human<
    "prepare" | "leadToeOff" | "leadContact" | "trailToeOff" | "trailContact"
  >({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "stepOver", index: 0 },
    parts: [],
    policy: { interrupts: STEP_OVER_CUTS },
  }),
);
