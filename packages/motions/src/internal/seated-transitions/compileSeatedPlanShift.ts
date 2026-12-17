import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Play the planned seat shift. The occurrence binds its cuts and its decision. */
export const compileSeatedPlanShift: ReturnType<typeof AutoMovieMotionCompiler.human<"shift">> =
  prepareBuiltinMotion<"shift">(() =>
    AutoMovieMotionCompiler.human<"shift">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [],
      policy: { family: "shift" },
    }),
  );
