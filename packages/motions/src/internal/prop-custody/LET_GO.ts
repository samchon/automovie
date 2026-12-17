import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { LetGoPhase } from "./LetGoPhase";

/**
 * A hand opens on what it holds, over whatever carries it.
 *
 * The hold before the opening and the opening last 0.15 s each. Both are
 * provisional, since no measured length of a voluntary release was found.
 */
export const LET_GO: ReturnType<typeof AutoMovieMotionCompiler.human<LetGoPhase>> =
  prepareBuiltinMotion<LetGoPhase>(() =>
    AutoMovieMotionCompiler.human<LetGoPhase>({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            { name: "hold", length: 0.15, event: false },
            { name: "open", length: 0.15 },
          ],
        },
      },
      base: { type: "entered", props: {} },
      parts: [{ type: "inputs", index: 0 }],
      policy: {
        decisive: "open",
        overlay: true,
        interrupts: defineHumanCuts({
          rows: [
            { target: "any", window: { start: "open", end: 1 }, blend: "quick" },
          ],
        }),
      },
    }),
  );
