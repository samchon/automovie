import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * The entered stance, the transported palm and its plant, then the balance
 * outcomes of the remaining stroke.
 */
export const prepareWipeStroke: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>((): typeof prepareWipeStroke =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        { type: "prepared", index: 0 },
        { type: "prepared", index: 1 },
      ],
      tail: { type: "prepared", index: 0 },
      // Each occurrence binds its own cuts after the remaining stroke.
      policy: {
        decisive: "strokeStart",
        overlay: true,
      },
    }),
  );
