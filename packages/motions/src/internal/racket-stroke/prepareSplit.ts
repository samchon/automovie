import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Bear the split step on its prepared support, then keep any held implement
 * in the admitted hand. Index by the hold: none, carried, or refused after the
 * support is admitted. The only operand is the carry. A refused hold is the
 * second bound part, and the admitted support is its playable prefix.
 */
export const prepareSplit: readonly ReturnType<typeof AutoMovieMotionCompiler.human<string>>[] =
  [undefined, "carry", "refused"].map((hold: string | undefined) =>
    prepareBuiltinMotion<string>(() =>
      AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "supported", index: 0 },
        base: { type: "prepared", index: 0 },
        parts: hold === "carry"
          ? [{ type: "input", operation: "custodyCarry", index: 0 }]
          : hold === "refused"
            ? [{ type: "prepared", index: 1 }]
            : [],
        policy: { family: "racket", decisive: "touchdown" },
      }),
    ),
  );
