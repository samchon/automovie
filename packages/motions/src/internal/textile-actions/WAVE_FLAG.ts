import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { HumanWaveFlagPhase } from "./HumanWaveFlagPhase";

/** The staff swings on the entered stance; the cloth follows its hoist. */
export const WAVE_FLAG: ReturnType<typeof AutoMovieMotionCompiler.human<HumanWaveFlagPhase, "settled">> =
  prepareBuiltinMotion<HumanWaveFlagPhase, "settled">(() =>
    AutoMovieMotionCompiler.human<HumanWaveFlagPhase, "settled">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "custodyMove", index: 0 }],
      policy: { decisive: "reversed" },
    }),
  );
