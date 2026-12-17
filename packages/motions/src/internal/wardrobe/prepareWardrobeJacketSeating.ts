import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { WardrobeJacketOnPhase } from "./WardrobeJacketOnPhase";
import { METADATA } from "./wardrobe/METADATA";

/**
 * Seat the held jacket over the entered support on the measured clock. The
 * shared cut tables are bound per occurrence to keep their identity.
 */
export const prepareWardrobeJacketSeating: ReturnType<typeof AutoMovieMotionCompiler.human<WardrobeJacketOnPhase, "relax">> =
  prepareBuiltinMotion<WardrobeJacketOnPhase, "relax">(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<WardrobeJacketOnPhase, "relax">> =>
      AutoMovieMotionCompiler.human<WardrobeJacketOnPhase, "relax">({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: "custodyPlace", index: 0 }],
        policy: { family: METADATA.family, decisive: "jacketWorn" },
      }),
  );
