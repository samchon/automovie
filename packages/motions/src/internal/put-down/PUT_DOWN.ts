import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { PUT_DOWN_CUTS } from "./PUT_DOWN_CUTS";

/**
 * The holding hand lays its prop on a destination, opens and withdraws. The
 * phases before `placed` name the stops on the way.
 */
export const PUT_DOWN: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "inputs", index: 0 }],
      policy: {
        decisive: "placed",
        family: "putDown",
        interrupts: PUT_DOWN_CUTS,
      },
    }),
  );
