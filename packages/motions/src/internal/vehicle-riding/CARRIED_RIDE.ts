import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Ride a moving seat, with every other contact and movement over that ride. */
export const CARRIED_RIDE: ReturnType<
  typeof AutoMovieMotionCompiler.human<string>
> = prepareBuiltinMotion<string>(() =>
  AutoMovieMotionCompiler.human<string>({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "ride", index: 0 },
    parts: [{ type: "inputs", index: 0, over: [0] }],
    policy: {},
  }),
);
