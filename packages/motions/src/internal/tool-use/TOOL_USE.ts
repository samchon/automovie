import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { HumanToolPhase } from "./HumanToolPhase";

/** Work with a held tool from the entered support, the grip kept throughout. */
export const TOOL_USE: ReturnType<typeof AutoMovieMotionCompiler.human<HumanToolPhase>> =
  prepareBuiltinMotion<HumanToolPhase>(() =>
    AutoMovieMotionCompiler.human<HumanToolPhase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "inputs", index: 0 }],
      policy: {
        decisive: "contact1",
        family: "useTool",
        interrupts: defineHumanCuts({
          rows: [
            {
              target: "stand",
              window: { start: "recover", end: 1 },
              blend: "deliberate",
            },
            {
              target: "putDown",
              window: { start: "recover", end: 1 },
              blend: "deliberate",
            },
          ],
        }),
      },
    }),
  );
