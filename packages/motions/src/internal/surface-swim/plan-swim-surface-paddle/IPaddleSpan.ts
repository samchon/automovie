import type { prepareExerciseKeyBlend } from "../../exercise-keys/prepareExerciseKeyBlend";
import type { IPaddlePhase } from "./IPaddlePhase";

/** The blend and progress between two consecutive paddle phases. */
export interface IPaddleSpan {
  from: IPaddlePhase;
  to: IPaddlePhase;
  blend: ReturnType<typeof prepareExerciseKeyBlend>;
  progress: (ratio: number) => number;
}
