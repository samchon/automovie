import type {
  IAutoMovieInspectionTrail,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IWorldRootSample {
  readonly detail: IAutoMovieInspectionTrail.ISample;
  readonly root: IAutoMovieVector3;
}
