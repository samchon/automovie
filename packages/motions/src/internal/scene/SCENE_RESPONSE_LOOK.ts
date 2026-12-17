import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Look from the displayed standing pose, cut into the listener's next act. */
export const SCENE_RESPONSE_LOOK: ReturnType<
  typeof AutoMovieMotionCompiler.human<"react" | "turn" | "track">
> = prepareBuiltinMotion<"react" | "turn" | "track">(() =>
  AutoMovieMotionCompiler.human<"react" | "turn" | "track">({
    type: "human",
    timing: { type: "input" },
    base: { type: "enteredStanding", props: {} },
    parts: [{ type: "input", operation: "lookAt", index: 0 }],
    policy: {
      overlay: true,
      interrupts: defineHumanCuts({
        rows: [
          { target: "stand", window: "anytime" },
          { target: "walk", window: "anytime", blend: "deliberate" },
          { target: "look", window: "anytime" },
        ],
      }),
    },
  }),
);
