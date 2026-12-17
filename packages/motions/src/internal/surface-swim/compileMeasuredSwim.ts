import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Fit a measured stroke as the base over one eventless phase of the swim
 * family. Each occurrence binds the measured phase length, the swim operand
 * and the shared surface cuts.
 */
export function compileMeasuredSwim<Phase extends string>(
  phase: Phase,
): ReturnType<typeof AutoMovieMotionCompiler.human<Phase>> {
  return prepareBuiltinMotion<Phase>(() =>
    AutoMovieMotionCompiler.human<Phase>({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [{ name: phase, length: 0, fixed: true, event: false }],
        },
      },
      base: { type: "input", operation: "swim", index: 0 },
      parts: [],
      policy: { family: "swim" },
    }),
  );
}
