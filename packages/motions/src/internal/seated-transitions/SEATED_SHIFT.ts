import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { UPPER_BODY_YIELDS } from "../entry-support/UPPER_BODY_YIELDS";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Shift along the seat, open to a rise or another shift once reseated. */
export const SEATED_SHIFT: ReturnType<
  typeof AutoMovieMotionCompiler.human<"prepare" | "seatOff" | "seatContact">
> = prepareBuiltinMotion<"prepare" | "seatOff" | "seatContact">(() =>
  AutoMovieMotionCompiler.human<"prepare" | "seatOff" | "seatContact">({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "scoot", index: 0 },
    parts: [],
    policy: {
      family: "shift",
      decisive: "seatContact",
      interrupts: defineHumanCuts({
        rows: [
          { target: "rise", window: { start: "seatContact", end: 1 } },
          { target: "shift", window: { start: "seatContact", end: 1 } },
          { target: "any", window: { start: "seatContact", end: 1 } },
        ],
      }),
      yields: UPPER_BODY_YIELDS,
    },
  }),
);
