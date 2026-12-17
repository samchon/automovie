import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { HOUSEHOLD_END_CUT } from "../household-placement/HOUSEHOLD_END_CUT";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { DropPhase } from "./DropPhase";

/** A held prop leaves the hand, which then relaxes, on the entered stance. */
export const PROP_DROP: ReturnType<typeof AutoMovieMotionCompiler.human<DropPhase>> =
  prepareBuiltinMotion<DropPhase>(() =>
    AutoMovieMotionCompiler.human<DropPhase>({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            {
              name: "hold",
              length: { type: "parameter", name: "holdSeconds" },
              fixed: true,
              event: false,
            },
            {
              name: "dropped",
              length: { type: "parameter", name: "openSeconds" },
              fixed: true,
            },
          ],
        },
      },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "custodyLaunch", index: 0 },
        { type: "input", operation: "handShape", index: 1 },
      ],
      policy: { decisive: "dropped", interrupts: HOUSEHOLD_END_CUT },
    }),
  );
