import type { IAutoMovieMotionHumanSwimStroke } from "@automovie/interface";

import { butterflyPeriod } from "../butterfly/butterflyPeriod";
import { KEY_SECONDS as SWIM_STROKE_KEY_SECONDS } from "./KEY_SECONDS";

/** The seconds of a cycle at the supplied tempo, independent of the body. */
export function period(
  stroke: IAutoMovieMotionHumanSwimStroke.Name,
  tempo: number,
): number {
  if (stroke === "butterfly") return butterflyPeriod(tempo);
  return SWIM_STROKE_KEY_SECONDS[stroke].reduce(
    (sum, seconds) => sum + seconds * tempo,
    0,
  );
}
