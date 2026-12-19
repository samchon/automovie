import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";

/** Each bringing hand lays its held site on a frame and keeps it there. */
export const SITE_BRING: ReturnType<
  typeof AutoMovieMotionCompiler.human<"bring" | "brought">
> = AutoMovieMotionCompiler.human<"bring" | "brought">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0 }],
    policy: { decisive: "brought" },
  });
