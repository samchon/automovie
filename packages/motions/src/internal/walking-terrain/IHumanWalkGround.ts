import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanWalkGroundFoot } from "./IHumanWalkGroundFoot";

/** The walked terrain's height and each foot's print placement. */
export interface IHumanWalkGround extends Record<
  AutoMovieHumanSide,
  IHumanWalkGroundFoot
> {
  /** The ground's height under a point, metres. */
  height(point: IAutoMovieVector3): number;
}
