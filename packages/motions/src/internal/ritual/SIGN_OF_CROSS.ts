import type { IAutoMovieMotionHumanRitual } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";

/** Cross oneself with one arm over whatever support was entered. */
export const SIGN_OF_CROSS: ReturnType<
  typeof AutoMovieMotionCompiler.human<
    "approach" | IAutoMovieMotionHumanRitual.ICrossRegion
  >
> =
    AutoMovieMotionCompiler.human<
      "approach" | IAutoMovieMotionHumanRitual.ICrossRegion
    >({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "reachArm", index: 0 }],
      policy: { interrupts: {}, decisive: "forehead" },
    });
