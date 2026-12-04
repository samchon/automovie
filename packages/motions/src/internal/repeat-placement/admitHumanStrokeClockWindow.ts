import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitHumanRepeatCount } from "./admitHumanRepeatCount";

/** Admit the cycles and open window shared by the two stroke clocks. */
export function admitHumanStrokeClockWindow(count: number, start: number, end: number): void {
  admitHumanRepeatCount(count);
  if (!(end > start))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "until",
      value: end,
      feasible: {
        kind: "range",
        minimum: start,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: "a repeated stroke's last cycle ends after its first begins",
      fix: "name an end instant after the start instant",
    });
}
