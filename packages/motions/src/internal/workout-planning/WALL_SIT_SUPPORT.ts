import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The wall sit's support on its prepared clock, its cuts bound per occurrence. */
export const WALL_SIT_SUPPORT: ReturnType<typeof AutoMovieMotionCompiler.human<"enter" | "seated" | "release", "relax">> =
  prepareBuiltinMotion<"enter" | "seated" | "release", "relax">(() =>
    AutoMovieMotionCompiler.human<"enter" | "seated" | "release", "relax">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "input", operation: "support", index: 0 },
      parts: [],
      policy: {},
    }),
  );
