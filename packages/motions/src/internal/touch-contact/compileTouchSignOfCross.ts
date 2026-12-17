import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { CrossPhase } from "./CrossPhase";

/** Trace the rite with one arm over the entered support on the measured clock. */
export const compileTouchSignOfCross: ReturnType<typeof AutoMovieMotionCompiler.human<CrossPhase>> =
  prepareBuiltinMotion<CrossPhase>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<CrossPhase>> =>
      AutoMovieMotionCompiler.human<CrossPhase>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: "reachArm", index: 0 }],
        policy: { interrupts: {}, decisive: "forehead" },
      }),
  );
