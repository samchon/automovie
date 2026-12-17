import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";
import type { DrillPhase } from "./DrillPhase";

/** Carry the drill, drive its trigger, then feed the held bit. */
export const DRILL: ReturnType<typeof AutoMovieMotionCompiler.human<DrillPhase>> =
  prepareBuiltinMotion<DrillPhase>(() =>
    AutoMovieMotionCompiler.human<DrillPhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        {
          type: "input",
          operation: "custodyCarry",
          index: 0,
          stopOnRefusal: true,
        },
        {
          type: "input",
          operation: "handDriveHeld",
          index: 1,
          stopOnRefusal: true,
        },
        { type: "input", operation: "traceAlong", index: 2 },
      ],
      policy: {
        decisive: "fed",
        family: "drill",
        interrupts: prepareRepeatGripCut("drill"),
      },
    }),
  );
