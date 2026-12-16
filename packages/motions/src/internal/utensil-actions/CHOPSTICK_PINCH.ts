import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";
import type { HumanChopstickPinchPhase } from "./HumanChopstickPinchPhase";

/**
 * Carry the chopsticks before the base, then close the index only after that
 * custody succeeds. A custody refusal keeps the policy.
 */
export const CHOPSTICK_PINCH: ReturnType<typeof AutoMovieMotionCompiler.human<HumanChopstickPinchPhase>> =
  prepareBuiltinMotion<HumanChopstickPinchPhase>(() =>
    AutoMovieMotionCompiler.human<HumanChopstickPinchPhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "custodyCarry", index: 0, at: "beforeBase" },
        { type: "input", operation: "handDriveHeld", index: 1, requires: [1] },
      ],
      policy: {
        decisive: "pinched",
        family: "pinchChopsticks",
        interrupts: prepareRepeatGripCut("pinchChopsticks"),
      },
    }),
  );
