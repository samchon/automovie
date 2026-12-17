import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";
import type { HumanSnipPhase } from "./HumanSnipPhase";

/**
 * Carry the scissors before the base, then drive the thumb ring only after
 * that custody succeeds. A custody refusal keeps the policy.
 */
export const SNIP: ReturnType<typeof AutoMovieMotionCompiler.human<HumanSnipPhase>> =
  prepareBuiltinMotion<HumanSnipPhase>(() =>
    AutoMovieMotionCompiler.human<HumanSnipPhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "custodyCarry", index: 0, at: "beforeBase" },
        { type: "input", operation: "handDriveHeld", index: 1, requires: [1] },
      ],
      policy: {
        decisive: "snipped",
        family: "snip",
        interrupts: prepareRepeatGripCut("snip"),
      },
    }),
  );
