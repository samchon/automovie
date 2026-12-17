import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The measured push over the admitted walk. */
export const compilePushPullMovedLoad: ReturnType<typeof AutoMovieMotionCompiler.human<"roll", "release">> =
  prepareBuiltinMotion<"roll", "release">(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<"roll", "release">> =>
      AutoMovieMotionCompiler.human<"roll", "release">({
        type: "human",
        timing: { type: "supported", index: 0 },
        base: { type: "prepared", index: 0 },
        parts: [
          { type: "input", operation: "custodyPush", index: 0, over: [0] },
        ],
        policy: { decisive: "release", family: "pushCarrier" },
      }),
  );
