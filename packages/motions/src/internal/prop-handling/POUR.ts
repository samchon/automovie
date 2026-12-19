import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * A pour: the holding arm's reach about the vessel's lip over the entered
 * base and the vessel's carry in that hand, decided at `flowStart`.
 */
export const POUR: ReturnType<
  typeof AutoMovieMotionCompiler.human<
    "approachStart" | "tipStart" | "flowStart" | "flowEnd" | "retreatStart"
  >
> = prepareBuiltinMotion<
  "approachStart" | "tipStart" | "flowStart" | "flowEnd" | "retreatStart"
>(() =>
  AutoMovieMotionCompiler.human<
    "approachStart" | "tipStart" | "flowStart" | "flowEnd" | "retreatStart"
  >({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [
      { type: "input", operation: "reachArm", index: 0 },
      { type: "input", operation: "custodyCarry", index: 1 },
    ],
    policy: { decisive: "flowStart" },
  }),
);
