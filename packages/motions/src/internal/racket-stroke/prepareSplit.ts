import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Bear the split step on its prepared support, then keep any held implement
 * in the admitted hand. Index by whether an implement is carried. The only
 * operand is the carry.
 */
export const prepareSplit: readonly ReturnType<typeof AutoMovieMotionCompiler.human<string>>[] =
  [false, true].map((carrying: boolean) =>
    prepareBuiltinMotion<string>(() =>
      AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "supported", index: 0 },
        base: { type: "prepared", index: 0 },
        parts: carrying ? [{ type: "input", operation: "custodyCarry", index: 0 }] : [],
        policy: { family: "racket", decisive: "touchdown" },
      }),
    ),
  );
