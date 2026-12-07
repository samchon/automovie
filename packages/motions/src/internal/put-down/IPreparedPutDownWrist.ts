import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IPutDownWrist } from "./IPutDownWrist";

export interface IPreparedPutDownWrist {
  first: IPutDownWrist;
  refit(posture: IAutoMovieMotionHumanPosture): IPutDownWrist;
}
