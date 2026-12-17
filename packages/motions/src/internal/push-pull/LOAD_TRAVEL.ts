import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { releasedCuts } from "../carrier/releasedCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { LoadTravelPhase } from "./LoadTravelPhase";

/** A walk and the load both hands move with it. */
export const LOAD_TRAVEL: ReturnType<typeof AutoMovieMotionCompiler.human<LoadTravelPhase>> =
  prepareBuiltinMotion<LoadTravelPhase>(() =>
    AutoMovieMotionCompiler.human<LoadTravelPhase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "enteredStanding", props: {} },
      parts: [{ type: "input", operation: "together", index: 0 }],
      policy: {
        decisive: "release",
        family: "pushCarrier",
        interrupts: releasedCuts,
      },
    }),
  );
