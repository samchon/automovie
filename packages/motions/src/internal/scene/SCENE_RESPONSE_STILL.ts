import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { UPPER_BODY_YIELDS } from "../entry-support/UPPER_BODY_YIELDS";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Keep the displayed standing pose, the upper body open to overlays. */
export const SCENE_RESPONSE_STILL: ReturnType<
  typeof AutoMovieMotionCompiler.human<"settling" | "settled">
> = prepareBuiltinMotion<"settling" | "settled">(() =>
  AutoMovieMotionCompiler.human<"settling" | "settled">({
    type: "human",
    timing: { type: "input" },
    base: { type: "enteredStanding", props: {} },
    parts: [],
    policy: {
      interrupts: defineHumanCuts({
        rows: [{ target: "any", window: "anytime" }],
      }),
      yields: UPPER_BODY_YIELDS,
    },
  }),
);
