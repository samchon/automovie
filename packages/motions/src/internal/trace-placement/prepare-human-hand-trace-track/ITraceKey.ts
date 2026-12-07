import type {
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface ITraceKey {
  time: number;
  type: "stop" | "pass";
  center: IAutoMovieVector3;
  correction: IAutoMovieVector3;
  seed?: IAutoMovieSwivelSeed;
}
