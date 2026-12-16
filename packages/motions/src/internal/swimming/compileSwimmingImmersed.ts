import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The admitted immersed support held over its own clock as a swim. */
export const compileSwimmingImmersed: ReturnType<typeof AutoMovieMotionCompiler.human<"immersed">> =
  prepareBuiltinMotion<"immersed">(() =>
    AutoMovieMotionCompiler.human<"immersed">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [],
      policy: { family: "swim" },
    }),
  );
