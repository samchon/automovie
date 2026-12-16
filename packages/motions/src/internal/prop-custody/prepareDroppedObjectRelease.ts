import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Release the prop, then relax the emptied hand, over the entered support. */
export const prepareDroppedObjectRelease: ReturnType<typeof AutoMovieMotionCompiler.human<"hold" | "dropped">> =
  prepareBuiltinMotion<"hold" | "dropped">(() =>
    AutoMovieMotionCompiler.human<"hold" | "dropped">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "custodyLaunch", index: 0 },
        // The hand relaxes even when the launch is refused.
        { type: "input", operation: "handShape", index: 1 },
      ],
      policy: { decisive: "dropped" },
    }),
  );
