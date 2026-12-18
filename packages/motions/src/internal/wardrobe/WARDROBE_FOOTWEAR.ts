import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { WARDROBE_RECOVERY_CUTS } from "./WARDROBE_RECOVERY_CUTS";
import type { WardrobeThreadPhase } from "./WardrobeThreadPhase";

/** Pass a foot through a shoe, the passage itself carrying the seated body. */
export const WARDROBE_FOOTWEAR: ReturnType<
  typeof AutoMovieMotionCompiler.human<WardrobeThreadPhase, string>
> = prepareBuiltinMotion<WardrobeThreadPhase, string>(() =>
  AutoMovieMotionCompiler.human<WardrobeThreadPhase, string>({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "reachThread", index: 0 },
    parts: [],
    policy: { family: "wardrobe", interrupts: WARDROBE_RECOVERY_CUTS },
  }),
);
