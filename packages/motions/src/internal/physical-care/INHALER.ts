import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { HOUSEHOLD_END_CUT } from "../household-placement/HOUSEHOLD_END_CUT";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { InhalerPhase } from "./InhalerPhase";

/** A held inhaler is raised, pressed and lowered on the entered stance. */
export const INHALER: ReturnType<typeof AutoMovieMotionCompiler.human<InhalerPhase>> =
  prepareBuiltinMotion<InhalerPhase>(() =>
    AutoMovieMotionCompiler.human<InhalerPhase>({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            {
              name: "raise",
              length: { type: "parameter", name: "raiseSeconds" },
              fixed: true,
              event: false,
            },
            {
              name: "sealed",
              length: { type: "parameter", name: "pressSeconds" },
              fixed: true,
            },
            {
              name: "actuated",
              length: { type: "parameter", name: "releaseSeconds" },
              fixed: true,
            },
            {
              name: "lower",
              length: { type: "parameter", name: "lowerSeconds" },
              fixed: true,
            },
          ],
        },
      },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "custodyMove", index: 0 },
        // The pressing digit stays on the inhaler as the hand moves it.
        { type: "input", operation: "handSequence", index: 1, over: [1] },
      ],
      policy: { decisive: "actuated", interrupts: HOUSEHOLD_END_CUT },
    }),
  );
