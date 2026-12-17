import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The held object moves in the hand over the entered support. */
export const prepareInHandRegrasp: ReturnType<typeof AutoMovieMotionCompiler.human<"move", "done">> =
  prepareBuiltinMotion<"move", "done">(() =>
    AutoMovieMotionCompiler.human<"move", "done">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "prepared", index: 0 }],
      policy: {},
    }),
  );
