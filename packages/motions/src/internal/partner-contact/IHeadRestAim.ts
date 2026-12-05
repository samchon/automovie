import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";
import type { IHeadRestAimAngles } from "./IHeadRestAimAngles";
import type { IHeadRestAimSolution } from "./IHeadRestAimSolution";

/**
 * A prepared aim for one body, entry and region.
 */
export interface IHeadRestAim {
  /**
   * The posture an aim writes at its full share.
   */
  posed(s: IHeadRestAimAngles): IAutoMovieMotionHumanPosture;

  /**
   * The angles that bring the region nearest a point, with the miss.
   */
  solve(at: IAutoMovieVector3): IHeadRestAimSolution;

  /**
   * The angles that move a solved aim's region onto a moving point.
   */
  follow(solved: IHeadRestAimSolution): (to: IAutoMovieVector3) => IHeadRestAimAngles;
}
