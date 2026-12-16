import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { HUMAN_TOUCH_OVERLAY } from "./HUMAN_TOUCH_OVERLAY";

/**
 * The touch over its carrier with its contact phrase and arm parts.
 * The occurrence binds the realized clock, the base, the parts and the cuts.
 */
export const compileHumanTouch: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "summary", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [],
      tail: { type: "prepared", index: 0 },
      policy: { family: "touch", overlay: HUMAN_TOUCH_OVERLAY },
    }),
  );
