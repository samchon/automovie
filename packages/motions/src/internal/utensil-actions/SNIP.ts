import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";
import type { HumanSnipPhase } from "./HumanSnipPhase";

/** Open the held scissors with the thumb ring, hold and close them. */
export const SNIP: ReturnType<typeof AutoMovieMotionCompiler.human<HumanSnipPhase>> =
  prepareBuiltinMotion<HumanSnipPhase>(() =>
    AutoMovieMotionCompiler.human<HumanSnipPhase>({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            {
              name: "opening",
              length: { type: "parameter", name: "openSeconds" },
              fixed: true,
              event: false,
            },
            {
              name: "opened",
              length: { type: "parameter", name: "dwellSeconds" },
              fixed: true,
            },
            {
              name: "closing",
              length: { type: "parameter", name: "closeSeconds" },
              fixed: true,
            },
            { name: "snipped", length: 0, fixed: true },
          ],
        },
      },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "custodyCarry", index: 0 },
        { type: "input", operation: "handDriveHeld", index: 1 },
      ],
      policy: {
        decisive: "snipped",
        family: "snip",
        interrupts: prepareRepeatGripCut("snip"),
      },
    }),
  );
