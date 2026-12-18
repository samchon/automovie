import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Glide on a deck or on runners, with the hands' grips over that glide. */
export const CARRIED_GLIDE: ReturnType<
  typeof AutoMovieMotionCompiler.human<string>
> = prepareBuiltinMotion<string>(() =>
  AutoMovieMotionCompiler.human<string>({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "glide", index: 0 },
    parts: [{ type: "inputs", index: 0, over: [0] }],
    policy: {},
  }),
);
