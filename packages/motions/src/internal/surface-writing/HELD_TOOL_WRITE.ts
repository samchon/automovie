import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The held pen traces its course once its custody is admitted. */
export const HELD_TOOL_WRITE: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        {
          type: "input",
          operation: "custodyCarry",
          index: 0,
          stopOnRefusal: true,
        },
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
