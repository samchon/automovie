import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";
import type { HumanCutWithKnifeAndForkPhase } from "./HumanCutWithKnifeAndForkPhase";

/** Hold the food with the fork while the blade follows its course. */
export const CUT_WITH_KNIFE_AND_FORK: ReturnType<typeof AutoMovieMotionCompiler.human<HumanCutWithKnifeAndForkPhase>> =
  prepareBuiltinMotion<HumanCutWithKnifeAndForkPhase>(() =>
    AutoMovieMotionCompiler.human<HumanCutWithKnifeAndForkPhase>({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            {
              name: "cutStart",
              length: { type: "parameter", name: "seconds" },
              fixed: true,
            },
            { name: "cutEnd", length: 0, fixed: true },
          ],
        },
      },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "custodyCarry", index: 0 },
        { type: "input", operation: "custodyCarry", index: 1 },
        { type: "input", operation: "traceAlong", index: 2 },
      ],
      policy: {
        decisive: "cutEnd",
        family: "cutWithKnifeAndFork",
        interrupts: prepareRepeatGripCut("cutWithKnifeAndFork"),
      },
    }),
  );
