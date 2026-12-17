import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Cross one leg over the stationary seat, open once the foot is down. */
export const SEATED_ANKLE_CROSS: ReturnType<
  typeof AutoMovieMotionCompiler.human<
    "lift" | "ankleContact" | "ankleRelease" | "footDown"
  >
> = prepareBuiltinMotion<
  "lift" | "ankleContact" | "ankleRelease" | "footDown"
>(() =>
  AutoMovieMotionCompiler.human<
    "lift" | "ankleContact" | "ankleRelease" | "footDown"
  >({
    type: "human",
    timing: { type: "input" },
    base: AutoMovieMotionHumanBase.requireStationarySeatAndFeet(),
    parts: [{ type: "input", operation: "reachLeg", index: 0 }],
    policy: {
      family: "crossAnkleOverKnee",
      decisive: "ankleContact",
      accepts: defineHumanCuts({
        rows: [{ target: "sit", window: { start: "seated", end: 1 } }],
      }),
      interrupts: defineHumanCuts({
        rows: [
          { target: "rise", window: { start: "footDown", end: 1 } },
          {
            target: "crossAnkleOverKnee",
            window: { start: "footDown", end: 1 },
          },
        ],
      }),
    },
  }),
);
