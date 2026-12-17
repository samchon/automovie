import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Keep a refused route's placed walk over the travel clock.
 *
 * The walk keeps its own events. The clock publishes no phase events, and the
 * occurrence binds no travel cuts.
 */
export const prepareNavigationRefusal: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
      AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "prepared", index: 0, events: "omit" },
        base: { type: "prepared", index: 0 },
        parts: [],
        policy: {},
      }),
  );
