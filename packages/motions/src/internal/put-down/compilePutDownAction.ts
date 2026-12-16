import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * The placement over its carrier with its socket approach and release.
 * The occurrence binds the realized clock, the base, the parts and the cuts.
 */
export const compilePutDownAction: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "summary", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [],
      tail: { type: "prepared", index: 0 },
      policy: { family: "putDown", overlay: true },
    }),
  );
