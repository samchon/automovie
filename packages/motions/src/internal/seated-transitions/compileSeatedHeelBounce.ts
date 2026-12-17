import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Bounce a heel over the held seat. The occurrence binds its ends, cuts and decision. */
export const compileSeatedHeelBounce: ReturnType<typeof AutoMovieMotionCompiler.human<"bounce">> =
  prepareBuiltinMotion<"bounce">(() =>
    AutoMovieMotionCompiler.human<"bounce">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {}, bindEnds: true },
      parts: [
        { type: "input", operation: "footBounce", index: 0, at: "beforeBase" },
      ],
      policy: { family: "seatedHeelBounce" },
    }),
  );
