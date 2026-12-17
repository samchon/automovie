import type { IAutoMovieMotionHumanPart } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { StretchInstant } from "./StretchInstant";
import type { StretchPlan } from "./StretchPlan";

/**
 * Stand, then stretch, smoothly cut at any time, the stance publishing the
 * bound defaults the stretch read. The first plan tilts the head, the second
 * leans the trunk and, once the lean is admitted, raises the arms over it.
 * Operands are the stance, then the tilt, or the lean and the arms.
 */
export const STRETCHES: readonly StretchPlan[] = ([
  [{ type: "input", operation: "lookTilt", index: 1 }],
  [
    { type: "input", operation: "trunkLean", index: 1 },
    { type: "input", operation: "add", index: 2, requires: [1] },
  ],
] satisfies IAutoMovieMotionHumanPart<StretchInstant>[][]).map(
  (parts: IAutoMovieMotionHumanPart<StretchInstant>[]): StretchPlan =>
    prepareBuiltinMotion<StretchInstant>(() =>
      AutoMovieMotionCompiler.human<StretchInstant>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        bindBaseDefaults: true,
        base: { type: "input", operation: "stand", index: 0 },
        onBaseFailure: { events: "none" },
        parts,
        policy: {
          interrupts: defineHumanCuts({
            rows: [{ target: "any", window: "anytime", blend: "smooth" }],
          }),
        },
      }),
    ),
);
