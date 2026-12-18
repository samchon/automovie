import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { WARDROBE_RECOVERY_CUTS } from "./WARDROBE_RECOVERY_CUTS";
import type { WardrobeOverheadPhase } from "./WardrobeOverheadPhase";

/** Bring a shell or a loop over a head with both hands, on the entered support. */
export const WARDROBE_OVERHEAD: ReturnType<
  typeof AutoMovieMotionCompiler.human<WardrobeOverheadPhase, "relax">
> = prepareBuiltinMotion<WardrobeOverheadPhase, "relax">(() =>
  AutoMovieMotionCompiler.human<WardrobeOverheadPhase, "relax">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "reachOverHead", index: 0 }],
    policy: {
      family: "dress",
      decisive: "release",
      interrupts: WARDROBE_RECOVERY_CUTS,
    },
  }),
);
