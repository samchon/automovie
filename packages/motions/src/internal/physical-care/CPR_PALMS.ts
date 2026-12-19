import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";

/** Bring both hands down from the entered kneel. */
export const CPR_PALMS: ReturnType<
  typeof AutoMovieMotionCompiler.human<"approach" | "handsPlaced">
> = AutoMovieMotionCompiler.human<"approach" | "handsPlaced">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: { require: { base: "kneeling" } } },
    parts: [{ type: "inputs", index: 0 }],
    policy: { decisive: "handsPlaced" },
  });
