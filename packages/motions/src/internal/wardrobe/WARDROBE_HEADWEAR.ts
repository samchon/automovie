import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { WardrobeHeadwearPhase } from "./WardrobeHeadwearPhase";

/** Put on a held hat or glasses while the free hand steadies them. */
export const WARDROBE_HEADWEAR: ReturnType<
  typeof AutoMovieMotionCompiler.human<WardrobeHeadwearPhase, "ready">
> = prepareBuiltinMotion<WardrobeHeadwearPhase, "ready">(() =>
  AutoMovieMotionCompiler.human<WardrobeHeadwearPhase, "ready">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0 }],
    policy: {
      family: "dress",
      overlay: true,
      decisive: "stroke",
      interrupts: defineHumanCuts({
        rows: [
          { target: "stand", window: "fromRelax", blend: "deliberate" },
          { target: "walk", window: "fromRelax", blend: "deliberate" },
        ],
      }),
    },
  }),
);
