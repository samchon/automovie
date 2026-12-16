import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Share the orienting sequence between everyday and dialogue looks.
 * Each occurrence supplies its own clock, base, live gaze and cuts.
 * Keep the timing outcome after the gaze to preserve finding order.
 */
export const prepareOverlayLook: ReturnType<
  typeof AutoMovieMotionCompiler.human<"react" | "turn" | "track">
> = prepareBuiltinMotion<"react" | "turn" | "track">((): typeof prepareOverlayLook =>
  AutoMovieMotionCompiler.human<"react" | "turn" | "track">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "prepared", index: 0 },
    parts: [
      { type: "input", operation: "lookAt", index: 0 },
      { type: "prepared", index: 1 },
    ],
    policy: { overlay: true },
  }),
);
