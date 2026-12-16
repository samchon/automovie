import type { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { compileOverlayLook } from "./compileOverlayLook";

/**
 * Share the orienting sequence between everyday and dialogue looks, keyed by
 * the support the look stands on. Each occurrence supplies its own clock, live
 * gaze at operand zero, the timing outcome at prepared part zero and its cuts.
 * A settled stance reads its arguments at operand one. Keep the timing outcome
 * after the gaze to preserve finding order.
 */
export const prepareOverlayLook: Record<
  "stand" | "entered" | "enteredStanding",
  ReturnType<typeof AutoMovieMotionCompiler.human<"react" | "turn" | "track">>
> = {
  stand: compileOverlayLook({ type: "input", operation: "stand", index: 1 }),
  entered: compileOverlayLook({ type: "entered", props: {} }),
  enteredStanding: compileOverlayLook({ type: "enteredStanding", props: {} }),
};
