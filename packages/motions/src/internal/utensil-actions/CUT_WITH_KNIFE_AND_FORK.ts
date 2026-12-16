import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { HumanCutWithKnifeAndForkPhase } from "./HumanCutWithKnifeAndForkPhase";

/** Both grips are fitted before either is inspected. Only two held utensils reach the cut. */
export const CUT_WITH_KNIFE_AND_FORK: ReturnType<typeof AutoMovieMotionCompiler.human<HumanCutWithKnifeAndForkPhase>> =
  prepareBuiltinMotion<HumanCutWithKnifeAndForkPhase>(() =>
    AutoMovieMotionCompiler.human<HumanCutWithKnifeAndForkPhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      independentPrefix: 2,
      parts: [
        { type: "input", operation: "custodyCarry", index: 0 },
        { type: "input", operation: "custodyCarry", index: 1 },
        { type: "input", operation: "traceAlong", index: 2 },
      ],
      policy: { decisive: "cutEnd", family: "cutWithKnifeAndFork" },
    }),
  );
