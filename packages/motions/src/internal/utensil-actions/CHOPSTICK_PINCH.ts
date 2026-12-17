import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";
import type { HumanChopstickPinchPhase } from "./HumanChopstickPinchPhase";

/** Close the held chopsticks with the index finger, hold and open them. */
export const CHOPSTICK_PINCH: ReturnType<typeof AutoMovieMotionCompiler.human<HumanChopstickPinchPhase>> =
  prepareBuiltinMotion<HumanChopstickPinchPhase>(() =>
    AutoMovieMotionCompiler.human<HumanChopstickPinchPhase>({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            {
              name: "closing",
              length: { type: "parameter", name: "pinchSeconds" },
              fixed: true,
              event: false,
            },
            {
              name: "pinched",
              length: { type: "parameter", name: "dwellSeconds" },
              fixed: true,
            },
            {
              name: "opening",
              length: { type: "parameter", name: "openSeconds" },
              fixed: true,
            },
          ],
        },
      },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "custodyCarry", index: 0 },
        { type: "input", operation: "handDriveHeld", index: 1 },
      ],
      policy: {
        decisive: "pinched",
        family: "pinchChopsticks",
        interrupts: prepareRepeatGripCut("pinchChopsticks"),
      },
    }),
  );
