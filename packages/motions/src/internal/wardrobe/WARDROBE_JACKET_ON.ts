import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { WARDROBE_ENTRY_CUTS } from "./WARDROBE_ENTRY_CUTS";
import { WARDROBE_RECOVERY_CUTS } from "./WARDROBE_RECOVERY_CUTS";

/** Seat a held jacket over the entered support. */
export const WARDROBE_JACKET_ON: ReturnType<
  typeof AutoMovieMotionCompiler.human<"approach" | "jacketWorn", "relax">
> = prepareBuiltinMotion<"approach" | "jacketWorn", "relax">(() =>
  AutoMovieMotionCompiler.human<"approach" | "jacketWorn", "relax">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "custodyPlace", index: 0 }],
    policy: {
      family: "wardrobe",
      decisive: "jacketWorn",
      accepts: WARDROBE_ENTRY_CUTS,
      interrupts: WARDROBE_RECOVERY_CUTS,
    },
  }),
);
