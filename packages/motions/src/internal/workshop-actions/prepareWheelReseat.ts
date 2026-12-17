import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { WheelReseatPhase } from "./WheelReseatPhase";

/** Withdraw and remount the held wheel over the entered support on the measured clock. */
export const prepareWheelReseat: ReturnType<typeof AutoMovieMotionCompiler.human<WheelReseatPhase>> =
  prepareBuiltinMotion<WheelReseatPhase>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<WheelReseatPhase>> =>
      AutoMovieMotionCompiler.human<WheelReseatPhase>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: "custodyPlace", index: 0 }],
        policy: { decisive: "mounted", family: "reseatWheel" },
      }),
  );
