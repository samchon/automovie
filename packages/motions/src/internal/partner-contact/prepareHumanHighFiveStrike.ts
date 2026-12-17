import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { HUMAN_HIGH_FIVE_POLICY } from "./HUMAN_HIGH_FIVE_POLICY";
import type { HumanHighFivePhase } from "./HumanHighFivePhase";

/** The striking arm reaches the shared contact over the entered support. */
export const prepareHumanHighFiveStrike: ReturnType<typeof AutoMovieMotionCompiler.human<HumanHighFivePhase>> =
  prepareBuiltinMotion<HumanHighFivePhase>(() =>
    AutoMovieMotionCompiler.human<HumanHighFivePhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "reachArm", index: 0 }],
      tail: { type: "prepared", index: 0 },
      policy: HUMAN_HIGH_FIVE_POLICY,
    }),
  );
