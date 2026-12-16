import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Overlay the prepared tool cycles on their own summary. The occurrence binds the cut windows and decision. */
export const prepareToolUseSummary: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "summary", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [],
      policy: { overlay: true },
    }),
  );
