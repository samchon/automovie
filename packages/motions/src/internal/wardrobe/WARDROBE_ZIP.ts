import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { WARDROBE_ENTRY_CUTS } from "./WARDROBE_ENTRY_CUTS";
import { WARDROBE_RECOVERY_CUTS } from "./WARDROBE_RECOVERY_CUTS";
import type { WardrobeZipPhase } from "./WardrobeZipPhase";

/** Draw a zip to its stop over the entered support. */
export const WARDROBE_ZIP: ReturnType<
  typeof AutoMovieMotionCompiler.human<WardrobeZipPhase, "relax">
> = prepareBuiltinMotion<WardrobeZipPhase, "relax">(() =>
  AutoMovieMotionCompiler.human<WardrobeZipPhase, "relax">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "gripDrive", index: 0 }],
    policy: {
      family: "wardrobe",
      decisive: "strokeEnd",
      accepts: WARDROBE_ENTRY_CUTS,
      interrupts: WARDROBE_RECOVERY_CUTS,
    },
  }),
);
