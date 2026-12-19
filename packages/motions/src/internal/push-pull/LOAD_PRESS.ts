import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import { releasedCuts } from "../carrier/releasedCuts";
import type { LoadPressPhase } from "./LoadPressPhase";

/** Both palms press a load that stays where it stands, the feet planted. */
export const LOAD_PRESS: ReturnType<typeof AutoMovieMotionCompiler.human<LoadPressPhase>> =
    AutoMovieMotionCompiler.human<LoadPressPhase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "enteredStanding", props: {} },
      parts: [{ type: "input", operation: "custodyPush", index: 0 }],
      policy: {
        decisive: "press",
        family: "pushCarrier",
        interrupts: releasedCuts,
      },
    });
