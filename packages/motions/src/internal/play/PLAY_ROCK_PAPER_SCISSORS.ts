import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { SelectedSignPhase } from "./SelectedSignPhase";

/** Pump the fist and show the sign from the entered feet or seat. */
export const PLAY_ROCK_PAPER_SCISSORS: ReturnType<
  typeof AutoMovieMotionCompiler.human<SelectedSignPhase>
> = prepareBuiltinMotion<SelectedSignPhase>(() =>
  AutoMovieMotionCompiler.human<SelectedSignPhase>({
    type: "human",
    timing: { type: "input" },
    base: {
      type: "entered",
      props: { require: { base: ["standing", "seated"] } },
    },
    parts: [{ type: "inputs", index: 0 }],
    policy: {
      decisive: "reveal",
      interrupts: defineHumanCuts({
        rows: [{ target: "gesture", window: "fromRelax", blend: "smooth" }],
      }),
    },
  }),
);
