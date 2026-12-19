import type { AutoMovieHumanSide } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import { WARDROBE_ENTRY_CUTS } from "./WARDROBE_ENTRY_CUTS";
import { WARDROBE_RECOVERY_CUTS } from "./WARDROBE_RECOVERY_CUTS";
import type { WardrobeZipPhase } from "./WardrobeZipPhase";

/** Draw a zip to its stop with a free hand over the entered support. */
export const WARDROBE_ZIP: Readonly<
  Record<AutoMovieHumanSide, ReturnType<typeof declare>>
> = { left: declare("left"), right: declare("right") };

function declare(
  side: AutoMovieHumanSide,
): ReturnType<typeof AutoMovieMotionCompiler.human<WardrobeZipPhase, "relax">> {
  return AutoMovieMotionCompiler.human<WardrobeZipPhase, "relax">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: { require: { free: [side] } } },
    parts: [{ type: "input", operation: "gripDrive", index: 0 }],
    policy: {
      family: "wardrobe",
      decisive: "strokeEnd",
      accepts: WARDROBE_ENTRY_CUTS,
      interrupts: WARDROBE_RECOVERY_CUTS,
    },
  });
}
