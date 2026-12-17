import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { StretchStanceInstant } from "./StretchStanceInstant";

/** The bound stepped stance and the read defaults, cut only once settled back on both feet. */
export const prepareStance: ReturnType<typeof AutoMovieMotionCompiler.human<StretchStanceInstant>> =
  prepareBuiltinMotion<StretchStanceInstant>(() =>
    AutoMovieMotionCompiler.human<StretchStanceInstant>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "input", operation: "support", index: 0 },
      parts: [{ type: "prepared", index: 0 }],
      policy: {
        interrupts: defineHumanCuts({
          rows: [
            {
              target: "any",
              window: { start: "settled", end: 1 },
              blend: "smooth",
            },
          ],
        }),
      },
    }),
  );
