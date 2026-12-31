import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { listFrameRuns } from "./listFrameRuns";

/** List knots within the closed interval, retaining both sides of a repeated pass boundary. */
export function listFrameSeconds(
  source: AutoMoviePhysicsInfluencePreparing.IFrame | AutoMoviePhysicsInfluencePreparing.IMove | IAutoMovieStagedCurve | null,
  start: number = -Infinity,
  end: number = Infinity,
): number[] {
  return listFrameRuns(source, start, end).flat();
}
