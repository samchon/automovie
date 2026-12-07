import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type {
  IHumanReachMeasuredPoint as IMeasuredPoint,
} from "./IHumanReachMeasuredPoint";

export interface IHumanReachMeasuredResult extends IMeasuredPoint {
  frame: IAutoMovieRigidTransform;
}
