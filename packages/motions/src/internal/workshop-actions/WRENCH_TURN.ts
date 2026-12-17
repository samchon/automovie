import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { WrenchTurnPhase } from "./WrenchTurnPhase";

/** The wrench turns through its keys on the entered stance. */
export const WRENCH_TURN: ReturnType<typeof AutoMovieMotionCompiler.human<WrenchTurnPhase>> =
  prepareBuiltinMotion<WrenchTurnPhase>(() =>
    AutoMovieMotionCompiler.human<WrenchTurnPhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "custodyMove", index: 0 }],
      policy: { decisive: "turned", family: "wrenchTurn" },
    }),
  );
