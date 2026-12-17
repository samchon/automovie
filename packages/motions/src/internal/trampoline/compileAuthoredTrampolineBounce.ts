import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The prepared bounce on its own clock, decided at relax. Each occurrence binds the shared bounce cuts. */
export const compileAuthoredTrampolineBounce: ReturnType<typeof AutoMovieMotionCompiler.human<"bounce", "relax">> =
  prepareBuiltinMotion<"bounce", "relax">(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<"bounce", "relax">> =>
      AutoMovieMotionCompiler.human<"bounce", "relax">({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "input", operation: "flightBounce", index: 0 },
        parts: [],
        policy: { family: "trampolineBounce", decisive: "relax" },
      }),
  );
