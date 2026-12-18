import type { AutoMovieHumanSide } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { UnderbodyReachPhase } from "./UnderbodyReachPhase";

/** Reach up with a free hand from the entered lying support. */
export const UNDERBODY_REACH: Readonly<
  Record<AutoMovieHumanSide, ReturnType<typeof declare>>
> = { left: declare("left"), right: declare("right") };

function declare(
  side: AutoMovieHumanSide,
): ReturnType<typeof AutoMovieMotionCompiler.human<UnderbodyReachPhase>> {
  return prepareBuiltinMotion<UnderbodyReachPhase>(() =>
    AutoMovieMotionCompiler.human<UnderbodyReachPhase>({
      type: "human",
      timing: { type: "input" },
      base: {
        type: "entered",
        props: { require: { base: "lying", free: [side] } },
      },
      parts: [{ type: "inputs", index: 0 }],
      policy: { decisive: "contact" },
    }));
}
