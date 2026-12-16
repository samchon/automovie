import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The lying base and the bound raised leg's keys, decided at the second reach. */
export const preparePnf: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "lie" },
      parts: [{ type: "input", operation: "poseKeys", index: 0 }],
      policy: {
        decisive: "reachEnd2",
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
