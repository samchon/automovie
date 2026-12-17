import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { UnderbodyReachPhase } from "./UnderbodyReachPhase";

/** Reach the free palm while retaining the admitted lying support. */
export const prepareUnderbodyReach: ReturnType<typeof AutoMovieMotionCompiler.human<UnderbodyReachPhase>> =
  prepareBuiltinMotion<UnderbodyReachPhase>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<UnderbodyReachPhase>> =>
      AutoMovieMotionCompiler.human<UnderbodyReachPhase>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "prepared", index: 0 },
        parts: [{ type: "input", operation: "reachArm", index: 0 }],
        policy: { decisive: "contact" },
      }),
  );
