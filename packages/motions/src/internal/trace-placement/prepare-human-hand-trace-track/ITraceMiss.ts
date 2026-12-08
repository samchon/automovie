import type { IAutoMovieVector3 } from "@automovie/interface";

export interface ITraceMiss {
  time: number;
  gap: number;
  bound: number;
  elbowProblem?: string;
  course?: {
    delta: IAutoMovieVector3;
    span: number;
    slip: number;
    depth: number;
  };
}
