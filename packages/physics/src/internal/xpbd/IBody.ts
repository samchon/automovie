import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBox } from "./IBox";

export interface IBody extends Omit<IBox, "halfExtents"> {
  halfExtents?: Vector;
  shape?: IAutoMoviePhysicalShape;
  attachments?: { shape: IAutoMoviePhysicalShape; friction: number }[];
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
