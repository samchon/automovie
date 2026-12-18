import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";
import type { DrillPhase } from "./DrillPhase";

/** Squeeze the trigger of the held drill, then feed and withdraw its bit. */
export const DRILL: ReturnType<typeof AutoMovieMotionCompiler.human<DrillPhase>> =
  prepareBuiltinMotion<DrillPhase>(() =>
    AutoMovieMotionCompiler.human<DrillPhase>({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            {
              name: "squeeze",
              length: { type: "parameter", name: "squeezeSeconds" },
              fixed: true,
              event: false,
            },
            {
              name: "feed",
              length: { type: "parameter", name: "feedSeconds" },
              fixed: true,
            },
            {
              name: "fed",
              length: { type: "parameter", name: "withdrawSeconds" },
              fixed: true,
            },
            {
              name: "withdrawn",
              length: { type: "parameter", name: "releaseSeconds" },
              fixed: true,
            },
          ],
        },
      },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "custodyCarry", index: 0 },
        { type: "input", operation: "handDriveHeld", index: 1 },
        { type: "input", operation: "reachArm", index: 2 },
      ],
      policy: {
        decisive: "fed",
        family: "drill",
        interrupts: prepareRepeatGripCut("drill"),
      },
    }),
  );
