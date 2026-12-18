import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The held pen's tip follows its course in the grip it was entered with. */
export const HELD_TOOL_WRITE: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "custodyCarry", index: 0 },
        { type: "input", operation: "traceAlong", index: 1 },
      ],
      policy: {
        family: "write",
        decisive: "strokeStart",
        interrupts: defineHumanCuts({
          rows: [
            { target: "write", window: { start: 1, end: 1 }, keep: ["grip"] },
          ],
        }),
      },
    }),
  );
