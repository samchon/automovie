import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { STANDING_WORKOUT_CUTS } from "./standing-workout/STANDING_WORKOUT_CUTS";

/** The repeated support alone. Another exercise follows as a standing workout does. */
export const prepareStandingExerciseSupport: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "supported", index: 0 },
      base: { type: "input", operation: "support", index: 0 },
      parts: [],
      policy: {
        family: "exercise",
        interrupts: {
          ...STANDING_WORKOUT_CUTS,
          exercise: STANDING_WORKOUT_CUTS.stand!,
        },
      },
    }),
  );
