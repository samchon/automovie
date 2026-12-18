import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { FastenerTurnPhase } from "./FastenerTurnPhase";
import { WHEEL_STROKE_TIMING } from "./WHEEL_STROKE_TIMING";

/** Turn a jack's handle by hand from the entered support. */
export const JACK_CRANK: ReturnType<typeof AutoMovieMotionCompiler.human<FastenerTurnPhase>> =
  prepareBuiltinMotion<FastenerTurnPhase>(() =>
    AutoMovieMotionCompiler.human<FastenerTurnPhase>({
      type: "human",
      timing: WHEEL_STROKE_TIMING,
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "gripDrive", index: 0 }],
      policy: { decisive: "turned", family: "crankJack" },
    }),
  );
