import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Publish the prepared stance and the whole fitted chain, ending in the ball
 * strike, under the occurrence's family.
 */
export const prepareHit: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [],
      tail: { type: "prepared", index: 0 },
      policy: {
        decisive: "impact",
        interrupts: defineHumanCuts({
          rows: [{ target: "stand", window: "fromRelax", blend: "deliberate" }],
        }),
      },
    }),
  );
