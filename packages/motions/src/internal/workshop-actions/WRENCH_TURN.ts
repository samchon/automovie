import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { WrenchTurnPhase } from "./WrenchTurnPhase";

/** The wrench turns through its keys on the entered stance. */
export const WRENCH_TURN: ReturnType<typeof AutoMovieMotionCompiler.human<WrenchTurnPhase>> =
  prepareBuiltinMotion<WrenchTurnPhase>(() =>
    AutoMovieMotionCompiler.human<WrenchTurnPhase>({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            {
              name: "turning",
              length: { type: "parameter", name: "firstSeconds" },
              fixed: true,
              event: false,
            },
            {
              name: "via",
              length: { type: "parameter", name: "finishSeconds" },
              fixed: true,
              event: false,
            },
            { name: "turned", length: 0, fixed: true },
          ],
        },
      },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "custodyMove", index: 0 }],
      policy: { decisive: "turned", family: "wrenchTurn" },
    }),
  );
