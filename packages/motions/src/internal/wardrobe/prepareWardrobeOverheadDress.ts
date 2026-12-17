import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { OverheadCue } from "./prepare-wardrobe-overhead-phases/OverheadCue";

/**
 * Publish the overhead reach, compiled before the entered support, over
 * that support on the shared overhead clock. The caller binds the recovery cuts.
 */
export const prepareWardrobeOverheadDress: ReturnType<typeof AutoMovieMotionCompiler.human<OverheadCue>> =
  prepareBuiltinMotion<OverheadCue>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<OverheadCue>> =>
      AutoMovieMotionCompiler.human<OverheadCue>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "entered", props: {} },
        parts: [
          {
            type: "input",
            operation: "reachOverHead",
            index: 0,
            at: "beforeBase",
          },
        ],
        policy: { family: "dress", decisive: "release" },
      }),
  );
