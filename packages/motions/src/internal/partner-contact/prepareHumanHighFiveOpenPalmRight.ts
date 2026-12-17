import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { HUMAN_HIGH_FIVE_POLICY } from "./HUMAN_HIGH_FIVE_POLICY";
import type { HumanHighFivePhase } from "./HumanHighFivePhase";

/** An upright right open palm over a support that releases the right arm. */
export const prepareHumanHighFiveOpenPalmRight: ReturnType<typeof AutoMovieMotionCompiler.human<HumanHighFivePhase>> =
  prepareBuiltinMotion<HumanHighFivePhase>(() =>
    AutoMovieMotionCompiler.human<HumanHighFivePhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: { releaseArm: "right" } },
      parts: [{ type: "input", operation: "reachOpenPalmReturn", index: 0 }],
      policy: HUMAN_HIGH_FIVE_POLICY,
    }),
  );
