import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Both feet on their rests, then both hands on the bars, all over the riding layer. */
export const prepareSeatedHandlebars: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>((): ReturnType<typeof AutoMovieMotionCompiler.human<string>> => AutoMovieMotionCompiler.human<string>({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "prepared", index: 0 },
    parts: [
      { type: "input", operation: "footPlant", index: 0, context: 0 },
      { type: "input", operation: "footPlant", index: 1, context: 0 },
      { type: "input", operation: "gripOn", index: 2, context: 0 },
      { type: "input", operation: "gripOn", index: 3, context: 0 },
    ],
    policy: {},
  }));
