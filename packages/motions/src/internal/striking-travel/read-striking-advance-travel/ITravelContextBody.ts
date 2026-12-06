import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

export interface ITravelContextBody {
  measure: Pick<IAutoMovieMotionHumanBody["measure"], "stature">;
}
