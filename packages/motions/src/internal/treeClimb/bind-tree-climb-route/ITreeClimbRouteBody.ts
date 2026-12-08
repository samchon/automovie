import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

export interface ITreeClimbRouteBody {
  massModel: Pick<IAutoMovieMotionHumanBody["massModel"], "mass">;
}
