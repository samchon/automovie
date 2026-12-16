import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * The casualty's chest response over the entered lying posture. A refused
 * lying base returns before the response is read.
 */
export const compileCprChestResponse: ReturnType<typeof AutoMovieMotionCompiler.human<"compressionWindow">> =
  prepareBuiltinMotion<"compressionWindow">(() =>
    AutoMovieMotionCompiler.human<"compressionWindow">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "lie" },
      onBaseFailure: { events: "none" },
      parts: [{ type: "input", operation: "bearingCompress", index: 0 }],
      policy: {},
    }),
  );
