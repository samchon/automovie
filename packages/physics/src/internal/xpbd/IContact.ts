import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBody } from "./IBody";

export interface IContact {
  a: IBody;
  b: IBody;
  localA: Vector;
  localB: Vector;
  normal: Vector;
  point: Vector;
  separation: number;
  impulse: number;
  impulseA: number;
  impulseB: number;
  delta: number;
}
