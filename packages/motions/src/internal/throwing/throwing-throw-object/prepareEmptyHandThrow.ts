import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";

/**
 * Strike the empty hand over the entered stance through release, then open it
 * over the original context, even after a refused arm. Operands are the arm
 * and the fingers. The bound tail follows them.
 */
export const prepareEmptyHandThrow: ReturnType<typeof AutoMovieMotionCompiler.human<"deliver" | "release">> =
  prepareBuiltinMotion<"deliver" | "release">(() =>
    AutoMovieMotionCompiler.human<"deliver" | "release">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "reachStrike", index: 0, over: [0] },
        { type: "input", operation: "handShape", index: 1 },
      ],
      tail: { type: "prepared", index: 0 },
      policy: { decisive: "release" },
    }),
  );
