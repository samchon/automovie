import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Rise from the seat, passing into a stand or a walk once standing. */
export const SEATED_RISE: ReturnType<
  typeof AutoMovieMotionCompiler.human<"prepare" | "seatOff" | "standing">
> = prepareBuiltinMotion<"prepare" | "seatOff" | "standing">(() =>
  AutoMovieMotionCompiler.human<"prepare" | "seatOff" | "standing">({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "standUp", index: 0 },
    parts: [],
    policy: {
      family: "rise",
      decisive: "standing",
      interrupts: defineHumanCuts({
        rows: [
          {
            target: "stand",
            window: { start: "standing", end: 1 },
            keep: ["stanceFoot"],
          },
          {
            target: "walk",
            window: { start: "standing", end: 1 },
            keep: ["stanceFoot"],
          },
        ],
      }),
    },
  }),
);
