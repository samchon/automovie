import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import type { Pair } from "./Pair";
import type { IClavicle } from "./IClavicle";

export interface ITarget {
  arm: IClavicle;
  parent: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  target: IAutoMovieVector3;
  local: IAutoMovieVector3;
  best: Pair;
}
