import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Yield under a press from the entered lying support. */
export const CHEST_YIELD: ReturnType<
  typeof AutoMovieMotionCompiler.human<"compressionWindow">
> = prepareBuiltinMotion<"compressionWindow">(() =>
  AutoMovieMotionCompiler.human<"compressionWindow">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: { require: { base: "lying" } } },
    parts: [{ type: "inputs", index: 0 }],
    policy: {},
  }),
);
