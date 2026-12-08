import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFoot } from "./IFoot";

/**
 * A foot's heel raised over a point.
 */
export function heelTarget(
  foot: IFoot,
  heel: IAutoMovieVector3,
  rise: number,
): IAutoMovieMotionHumanBodyFitTypes.ITarget {
  return {
    bone: foot.socket.bone,
    point: foot.socket.point,
    goal: { x: heel.x, y: heel.y + rise, z: heel.z },
    axes: ["x", "y", "z"],
  };
}
