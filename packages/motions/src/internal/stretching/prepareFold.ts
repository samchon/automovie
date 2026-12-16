import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The bound seated support alone on its supported clock, decided at full reach and cut smoothly once released. */
export const prepareFold: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "supported", index: 0 },
      base: { type: "input", operation: "support", index: 0 },
      parts: [],
      policy: {
        decisive: "reached",
        interrupts: {
          any: [
            {
              window: { start: "release", end: 1 },
              kind: "inertialize",
              entry: 0,
              blend: AutoMovieMotionHumanCut.blend("smooth"),
            },
          ],
        },
      },
    }),
  );
