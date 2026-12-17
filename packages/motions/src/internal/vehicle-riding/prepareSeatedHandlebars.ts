import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Ride the seat once admitted, then both feet on their rests and both hands on the bars over that layer. */
export const prepareSeatedHandlebars: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
      AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "supported", index: 0 },
        base: { type: "input", operation: "ride", index: 0 },
        parts: [
          { type: "input", operation: "footPlant", index: 1, over: [0] },
          { type: "input", operation: "footPlant", index: 2, over: [0] },
          { type: "input", operation: "gripOn", index: 3, over: [0] },
          { type: "input", operation: "gripOn", index: 4, over: [0] },
        ],
        policy: {},
      }),
  );
