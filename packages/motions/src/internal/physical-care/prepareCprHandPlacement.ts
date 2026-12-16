import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Both palms placed over the kneeling support, decisive once placed. A
 * refused kneel returns before the paired reach is read. The paired reach
 * runs in the original context.
 */
export const prepareCprHandPlacement: ReturnType<
  typeof AutoMovieMotionCompiler.human<"approach" | "handsPlaced">
> = prepareBuiltinMotion<"approach" | "handsPlaced">(() =>
  AutoMovieMotionCompiler.human<"approach" | "handsPlaced">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "input", operation: "kneel", index: 0 },
    onBaseFailure: { events: "none" },
    parts: [{ type: "input", operation: "reachBoth", index: 1 }],
    policy: { decisive: "handsPlaced" },
  }),
);
