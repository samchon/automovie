import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The displayed standing entry held through its settling cue, yielding the upper body. */
export const compileSceneResponseStill: ReturnType<typeof AutoMovieMotionCompiler.human<"settling" | "settled">> =
  prepareBuiltinMotion<"settling" | "settled">(() =>
    AutoMovieMotionCompiler.human<"settling" | "settled">({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            { name: "settling", length: 0, fixed: true, event: false },
            { name: "settled", length: 0, fixed: true },
          ],
        },
      },
      base: { type: "enteredStanding", props: {} },
      parts: [],
      policy: {
        interrupts: {
          any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
        },
        yields: [
          "head",
          "leftHand",
          "rightHand",
          "leftArm",
          "rightArm",
          "trunkTurn",
        ],
      },
    }),
  );
