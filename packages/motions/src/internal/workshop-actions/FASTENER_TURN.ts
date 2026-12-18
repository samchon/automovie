import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { FastenerTurnPhase } from "./FastenerTurnPhase";
import { WHEEL_STROKE_TIMING } from "./WHEEL_STROKE_TIMING";

/** Drive a fastener with the held wrench from the entered support. */
export const FASTENER_TURN: ReturnType<typeof AutoMovieMotionCompiler.human<FastenerTurnPhase>> =
  prepareBuiltinMotion<FastenerTurnPhase>(() =>
    AutoMovieMotionCompiler.human<FastenerTurnPhase>({
      type: "human",
      timing: WHEEL_STROKE_TIMING,
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "gripDriveTool", index: 0 }],
      policy: { decisive: "turned", family: "turnFastener" },
    }),
  );
