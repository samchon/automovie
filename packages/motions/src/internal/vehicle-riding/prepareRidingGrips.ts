import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Ride astride once the seat is admitted, then take both bars over the riding layer. */
export const prepareRidingGrips: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
      AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "supported", index: 0 },
        base: { type: "input", operation: "ride", index: 0 },
        parts: [
          { type: "input", operation: "gripOn", index: 1, over: [0] },
          { type: "input", operation: "gripOn", index: 2, over: [0] },
        ],
        policy: {},
      }),
  );
