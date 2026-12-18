import type { IExerciseBoutProps } from "./IExerciseBoutProps";
import type { Posture } from "./Posture";
import type { IExerciseSpan } from "./IExerciseSpan";

/** The two spans most exercises have: down, or open, and back. */
export function downAndUp(
  { tempo, top }: Pick<IExerciseBoutProps, "tempo" | "top">,
  bottom: (n: number) => Posture,
  stood: Posture,
): IExerciseSpan[] {
  return [
    {
      leave: "eccentricStart",
      arrive: "bottom",
      seconds: tempo.eccentricDuration,
      hold: tempo.bottomPauseDuration,
      posture: bottom,
    },
    {
      leave: "concentricStart",
      arrive: "top",
      seconds: tempo.concentricDuration,
      hold: top,
      posture: () => stood,
    },
  ];
}
