import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieRenderSelectPlacedChecksContinuity } from "./IAutoMovieRenderSelectPlacedChecksContinuity";

/** The sample and the production's declarations. */
export interface IAutoMovieRenderSelectPlacedChecksProps {
  /** Clock of the placed sample. */
  readonly time: IAutoMovieInspectionDiagnostics.ITime;
  /** Declared continuous tracks evaluated through the film's cut. */
  readonly continuity?: IAutoMovieRenderSelectPlacedChecksContinuity;
}
