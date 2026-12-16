import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";

/**
 * The lying support under the barbell path, decided at lockout. The bar moves
 * over the laid context the caller supplies.
 */
export const prepareBenchPressSupport: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [{ type: "input", operation: "custodyMove", index: 0, context: 0 }],
      policy: { decisive: "locked" },
    }),
  );
