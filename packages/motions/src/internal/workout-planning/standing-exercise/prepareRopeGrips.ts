import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";

/** Bear the turns once admitted, hold both handles over that layer, then turn the rope. */
export const prepareRopeGrips: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
      AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "supported", index: 0 },
        base: { type: "input", operation: "support", index: 0 },
        parts: [
          { type: "input", operation: "gripOn", index: 1, over: [0] },
          { type: "input", operation: "gripOn", index: 2, over: [0] },
          { type: "input", operation: "drive", index: 3 },
        ],
        policy: {},
      }),
  );
