import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";

/** Yield under a press from the entered lying support. */
export const CHEST_YIELD: ReturnType<
  typeof AutoMovieMotionCompiler.human<"compressionWindow">
> = AutoMovieMotionCompiler.human<"compressionWindow">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: { require: { base: "lying" } } },
    parts: [{ type: "inputs", index: 0 }],
    policy: {},
  });
