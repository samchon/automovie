import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Keep the entered stance beside the refused arm, which never reached the surface. */
export const prepareWipeRefusal: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>((): typeof prepareWipeRefusal =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "prepared", index: 0 }],
      policy: {},
    }),
  );
