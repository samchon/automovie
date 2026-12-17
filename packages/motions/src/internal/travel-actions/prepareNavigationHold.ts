import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Hold the admitted standing entry over a refused route's clock.
 *
 * The route never moves, so the clock publishes no phase events. Each
 * occurrence binds the travel cuts.
 */
export const prepareNavigationHold: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
      AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "prepared", index: 0, events: "omit" },
        base: { type: "enteredStanding", props: {} },
        parts: [],
        policy: {},
      }),
  );
