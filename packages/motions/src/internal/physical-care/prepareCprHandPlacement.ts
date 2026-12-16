import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Both palms placed over the admitted kneeling support, decisive once placed.
 * The paired reach runs in the original context.
 */
export const prepareCprHandPlacement: ReturnType<
  typeof AutoMovieMotionCompiler.human<"approach" | "handsPlaced">
> = prepareBuiltinMotion<"approach" | "handsPlaced">(() =>
  AutoMovieMotionCompiler.human<"approach" | "handsPlaced">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "prepared", index: 0 },
    parts: [{ type: "input", operation: "reachBoth", index: 0 }],
    policy: { decisive: "handsPlaced" },
  }),
);
