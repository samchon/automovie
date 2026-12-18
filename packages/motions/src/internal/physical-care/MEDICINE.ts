import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { HOUSEHOLD_END_CUT } from "../household-placement/HOUSEHOLD_END_CUT";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { MedicinePhase } from "./MedicinePhase";

/** A held cup is raised, tipped and lowered on the entered stance. */
export const MEDICINE: ReturnType<typeof AutoMovieMotionCompiler.human<MedicinePhase>> =
  prepareBuiltinMotion<MedicinePhase>(() =>
    AutoMovieMotionCompiler.human<MedicinePhase>({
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
              name: "atLips",
              length: { type: "parameter", name: "tipSeconds" },
              fixed: true,
            },
            {
              name: "tipped",
              length: { type: "parameter", name: "dwellSeconds" },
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
      parts: [{ type: "input", operation: "custodyMove", index: 0 }],
      policy: { decisive: "tipped", interrupts: HOUSEHOLD_END_CUT },
    }),
  );
