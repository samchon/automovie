import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * The held prop launched and the launcher's prop loosed from the same
 * opening hand over the carrier. Each occurrence binds its cuts.
 */
export const prepareReleaseLaunchLoose: ReturnType<typeof AutoMovieMotionCompiler.human<"hold" | "open">> =
  prepareBuiltinMotion<"hold" | "open">(() =>
    AutoMovieMotionCompiler.human<"hold" | "open">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "custodyLaunch", index: 0 },
        { type: "input", operation: "custodyLoose", index: 1 },
      ],
      policy: { overlay: true },
    }),
  );
