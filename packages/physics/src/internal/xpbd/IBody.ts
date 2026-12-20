import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBox } from "./IBox";

export interface IBody extends IBox {
  index: number;
  inverseMass: number;
  inertia: Vector;
  inverseInertia: Vector;
  velocity: Vector;
  spin: Vector;
  axes: Vector[];
  change: Vector;
  torque: Vector;
  count: number;
}
