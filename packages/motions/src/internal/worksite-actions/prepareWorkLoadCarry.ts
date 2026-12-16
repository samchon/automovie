import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The load's shared course over the admitted support. */
export const prepareWorkLoadCarry: ReturnType<typeof AutoMovieMotionCompiler.human<"carry" | "carried">> =
  prepareBuiltinMotion<"carry" | "carried">(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<"carry" | "carried">> =>
      AutoMovieMotionCompiler.human<"carry" | "carried">({
        type: "human",
        timing: { type: "supported", index: 0 },
        base: { type: "prepared", index: 0 },
        parts: [{ type: "input", operation: "custodyShare", index: 0, over: [0] }],
        policy: {
          decisive: "carried",
          family: "carryWorkLoad",
          interrupts: defineHumanCuts({
            rows: [
              {
                target: "any",
                window: { start: 1, end: 1 },
                keep: ["stanceFoot", "grip"],
              },
            ],
          }),
        },
      }),
  );
