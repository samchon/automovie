import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The held prop launched from the opening hand over the carrier. Each occurrence binds its cuts. */
export const prepareReleaseLaunch: ReturnType<typeof AutoMovieMotionCompiler.human<"hold" | "open">> =
  prepareBuiltinMotion<"hold" | "open">(() =>
    AutoMovieMotionCompiler.human<"hold" | "open">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "custodyLaunch", index: 0 }],
      policy: { overlay: true },
    }),
  );
