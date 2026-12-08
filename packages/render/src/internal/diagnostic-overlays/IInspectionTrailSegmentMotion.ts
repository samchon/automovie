import type { IAutoMovieInspectionTrail } from "@automovie/interface";

export interface IInspectionTrailSegmentMotion {
  route?: IAutoMovieInspectionTrail.IAuthoredRoute;
  samples: IAutoMovieInspectionTrail.ISample[];
}
