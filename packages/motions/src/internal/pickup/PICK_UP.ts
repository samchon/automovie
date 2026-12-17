import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { PICKUP_CUTS } from "./PICKUP_CUTS";
import type { PickUpPhase } from "./PickUpPhase";

/** One hand closes on a prop, lifts it and keeps it. */
export const PICK_UP: ReturnType<typeof AutoMovieMotionCompiler.human<PickUpPhase>> =
  prepareBuiltinMotion<PickUpPhase>(() =>
    AutoMovieMotionCompiler.human<PickUpPhase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "inputs", index: 0 }],
      policy: {
        decisive: "gripClosed",
        family: "pickUp",
        interrupts: PICKUP_CUTS,
      },
    }),
  );
