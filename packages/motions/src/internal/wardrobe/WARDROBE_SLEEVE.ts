import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { WARDROBE_RECOVERY_CUTS } from "./WARDROBE_RECOVERY_CUTS";
import type { WardrobeThreadPhase } from "./WardrobeThreadPhase";

/** Pass an arm through a sleeve over the entered support. */
export const WARDROBE_SLEEVE: ReturnType<
  typeof AutoMovieMotionCompiler.human<WardrobeThreadPhase, string>
> = prepareBuiltinMotion<WardrobeThreadPhase, string>(() =>
  AutoMovieMotionCompiler.human<WardrobeThreadPhase, string>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "reachThread", index: 0 }],
    policy: { family: "wardrobe", interrupts: WARDROBE_RECOVERY_CUTS },
  }),
);
