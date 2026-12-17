import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The entered stance supports the shuffle, decided at its first step. */
export const prepareSideShuffleStep: ReturnType<typeof AutoMovieMotionCompiler.human<"lead" | "follow" | "hold">> =
  prepareBuiltinMotion<"lead" | "follow" | "hold">(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<"lead" | "follow" | "hold">> =>
      AutoMovieMotionCompiler.human<"lead" | "follow" | "hold">({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: "stepShuffle", index: 0 }],
        policy: { decisive: "step1" },
      }),
  );
