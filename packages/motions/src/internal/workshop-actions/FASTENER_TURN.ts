import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { FastenerTurnPhase } from "./FastenerTurnPhase";

/** Drive the held wrench on the entered base. */
export const FASTENER_TURN: ReturnType<typeof AutoMovieMotionCompiler.human<FastenerTurnPhase>> =
  prepareBuiltinMotion<FastenerTurnPhase>(() =>
    AutoMovieMotionCompiler.human<FastenerTurnPhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "gripDriveTool", index: 0 }],
      policy: { decisive: "turned", family: "turnFastener" },
    }),
  );
