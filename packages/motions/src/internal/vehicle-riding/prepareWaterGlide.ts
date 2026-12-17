import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Both hands take their sites over the gliding deck. A refused glide keeps
 * only its realized span, without planned events or grips.
 */
export const prepareWaterGlide: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
      AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "input", operation: "glide", index: 0 },
        onBaseFailure: { events: "none" },
        parts: [
          { type: "input", operation: "gripOn", index: 1, over: [0] },
          { type: "input", operation: "gripOn", index: 2, over: [0] },
        ],
        policy: {},
      }),
  );
