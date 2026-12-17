import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Bounce one heel over the stationary seat, open once the heel is down. */
export const SEATED_HEEL_BOUNCE: ReturnType<
  typeof AutoMovieMotionCompiler.human<"bounce">
> = prepareBuiltinMotion<"bounce">(() =>
  AutoMovieMotionCompiler.human<"bounce">({
    type: "human",
    timing: { type: "input" },
    base: AutoMovieMotionHumanBase.requireStationarySeatAndFeet(),
    parts: [{ type: "input", operation: "footBounce", index: 0 }],
    policy: {
      family: "seatedHeelBounce",
      decisive: "heelDown",
      interrupts: defineHumanCuts({
        rows: [
          { target: "rise", window: { start: "heelDown", end: 1 } },
          { target: "seatedHeelBounce", window: { start: "heelDown", end: 1 } },
        ],
      }),
    },
  }),
);
