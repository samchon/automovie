import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The measured stroke fitted as the base on its own clock as a swim. Each occurrence binds the shared surface cuts. */
export const compileSwimmingButterfly: ReturnType<typeof AutoMovieMotionCompiler.human<"stroke">> =
  prepareBuiltinMotion<"stroke">(() =>
    AutoMovieMotionCompiler.human<"stroke">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "input", operation: "swim", index: 0 },
      parts: [],
      policy: { family: "swim" },
    }),
  );
