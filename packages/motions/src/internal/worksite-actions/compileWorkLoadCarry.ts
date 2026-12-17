import type { IAutoMovieMotionHumanComposition } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The load's shared course at operand `share`, layered over the given support. */
export function compileWorkLoadCarry(
  base: IAutoMovieMotionHumanComposition<"carry" | "carried">["base"],
  share: number,
): ReturnType<typeof AutoMovieMotionCompiler.human<"carry" | "carried">> {
  return prepareBuiltinMotion<"carry" | "carried">(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<"carry" | "carried">> =>
      AutoMovieMotionCompiler.human<"carry" | "carried">({
        type: "human",
        timing: { type: "supported", index: 0 },
        base,
        parts: [
          { type: "input", operation: "custodyShare", index: share, over: [0] },
        ],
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
}
