import { PERIOD } from "./PERIOD";
import { HumanMotionBound } from "../../human-refusal-diagnostics/HumanMotionBound";

/** Admit the measured cadence before preparing a body. */
export function butterflyPeriod(tempo: number): number {
  HumanMotionBound.within("tempo", tempo, 1, 1);
  return PERIOD;
}
