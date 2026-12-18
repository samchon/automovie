import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Lay the hands at their rest places over the entered support or a carrier.
 * Holding a place has no stroke, so a cut may open at any instant.
 */
export const REST_PLACEMENT: ReturnType<
  typeof AutoMovieMotionCompiler.human<
    "reach" | "lowered" | "placed" | "wrapped"
  >
> = prepareBuiltinMotion<"reach" | "lowered" | "placed" | "wrapped">(() =>
  AutoMovieMotionCompiler.human<"reach" | "lowered" | "placed" | "wrapped">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0 }],
    policy: {
      decisive: "placed",
      overlay: true,
      interrupts: defineHumanCuts({
        rows: [
          { target: "stand", window: { start: 0, end: 1 } },
          {
            target: "walk",
            window: { start: 0, end: 1 },
            blend: "deliberate",
          },
          { target: "look", window: { start: 0, end: 1 } },
          { target: "gesture", window: { start: 0, end: 1 } },
          { target: "rest", window: { start: 0, end: 1 } },
        ],
      }),
    },
  }),
);
