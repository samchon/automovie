import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { PERIOD } from "../../../sport/internal/PERIOD";

/** Admit the measured cadence before preparing a body. */
export function butterflyPeriod(tempo: number): number {
  AutoMovieMotionHumanRefusal.Bound.within("tempo", tempo, 1, 1);
  return PERIOD;
}
