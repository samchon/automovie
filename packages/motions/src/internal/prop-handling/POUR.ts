import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";

/**
 * A pour: the holding arm's reach about the vessel's lip over the entered
 * base and the vessel's carry in that hand, decided at `flowStart`.
 */
export const POUR: ReturnType<
  typeof AutoMovieMotionCompiler.human<
    "approachStart" | "tipStart" | "flowStart" | "flowEnd" | "retreatStart"
  >
> = AutoMovieMotionCompiler.human<
    "approachStart" | "tipStart" | "flowStart" | "flowEnd" | "retreatStart"
  >({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0 }],
    policy: { decisive: "flowStart" },
  });
