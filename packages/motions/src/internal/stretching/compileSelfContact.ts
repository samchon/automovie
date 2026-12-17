import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { SelfContactInstant } from "./SelfContactInstant";
import type { SelfContactPlan } from "./SelfContactPlan";

export function compileSelfContact(
  kind: "crossBody" | "quadriceps" | "tree",
): SelfContactPlan {
  const single: boolean = kind !== "crossBody";
  return prepareBuiltinMotion<SelfContactInstant>(() =>
    AutoMovieMotionCompiler.human<SelfContactInstant>({
      type: "human",
      timing: { type: "supported", index: 0 },
      base: { type: "input", operation: "support", index: 0 },
      // The read defaults follow the support. The quadriceps hand closes over
      // the support alone, without those defaults.
      parts: kind === "quadriceps"
        ? [{ type: "prepared", index: 0 }, { type: "input", operation: "handClose", index: 1, over: [0] }]
        : [{ type: "prepared", index: 0 }],
      policy: {
        decisive: "reachEnd",
        interrupts: defineHumanCuts({
          rows: [{ target: "any", window: single ? { start: "settled", end: 1 } : "anytime", blend: "smooth" }],
        }),
      },
    }),
  );
}
