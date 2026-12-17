import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Move the held spoon through its loading pose and lift it, any food mounted on it. */
export const SCOOP: ReturnType<typeof AutoMovieMotionCompiler.human<"loading" | "scooped" | "lifted">> =
  prepareBuiltinMotion<"loading" | "scooped" | "lifted">(() =>
    AutoMovieMotionCompiler.human<"loading" | "scooped" | "lifted">({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            {
              name: "loading",
              length: { type: "parameter", name: "scoopSeconds" },
              fixed: true,
            },
            {
              name: "scooped",
              length: { type: "parameter", name: "liftSeconds" },
              fixed: true,
            },
            { name: "lifted", length: 0, fixed: true },
          ],
        },
      },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "custodyMove", index: 0 },
        { type: "inputs", index: 0 },
      ],
      policy: {
        decisive: "scooped",
        family: "scoop",
        interrupts: defineHumanCuts({
          rows: [
            { target: "handToFace", window: { start: 1, end: 1 }, keep: ["grip"] },
            { target: "scoop", window: { start: 1, end: 1 }, keep: ["grip"] },
            { target: "putDown", window: { start: 1, end: 1 }, keep: ["grip"] },
          ],
        }),
      },
    }),
  );
