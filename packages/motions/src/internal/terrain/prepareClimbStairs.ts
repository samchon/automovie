import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The entered stance carries the stair climb to arrival on the occurrence's clock. */
export const prepareClimbStairs: ReturnType<typeof AutoMovieMotionCompiler.human<"climb" | "arrived">> =
  prepareBuiltinMotion<"climb" | "arrived">(() =>
    AutoMovieMotionCompiler.human<"climb" | "arrived">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "stepClimb", index: 0 }],
      policy: {
        decisive: "arrived",
        // The climb ends into standing or walking once both feet are on the
        // last tread.
        interrupts: defineHumanCuts({
          rows: [
            {
              target: "stand",
              window: { start: "arrived", end: 1 },
              blend: "deliberate",
            },
            {
              target: "walk",
              window: { start: "arrived", end: 1 },
              blend: "deliberate",
            },
          ],
        }),
      },
    }),
  );
