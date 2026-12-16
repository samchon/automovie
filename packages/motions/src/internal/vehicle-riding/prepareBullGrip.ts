import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Ride the saddle astride once admitted, then hold the live handle over the riding layer. */
export const prepareBullGrip: ReturnType<typeof AutoMovieMotionCompiler.human<"approach" | "handleHeld">> =
  prepareBuiltinMotion<"approach" | "handleHeld">(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<"approach" | "handleHeld">> =>
      AutoMovieMotionCompiler.human<"approach" | "handleHeld">({
        type: "human",
        timing: { type: "supported", index: 0 },
        base: { type: "input", operation: "ride", index: 0 },
        parts: [{ type: "input", operation: "gripOn", index: 1, over: [0] }],
        policy: { decisive: "handleHeld" },
      }),
  );
