import type {
  IAutoMovieMotionHumanToolWork,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IToolWork } from "../IToolWork";
import type { ISawPoseFit } from "./ISawPoseFit";

/** Prepared inputs for comparing tool poses on the entry trunk. */
export interface IToolPoseInput {
  /**
   * The `kind` `the tool planner` prepared.
   */
  kind: IAutoMovieMotionHumanToolWork.Kind;

  /**
   * The `posed` `the tool planner` prepared.
   */
  posed: (axis: IAutoMovieVector3) => IToolWork;

  /**
   * The `forward` `the tool planner` prepared.
   */
  forward: IAutoMovieVector3;

  /**
   * The `down` `the tool planner` prepared.
   */
  down: IAutoMovieVector3;

  /**
   * The `up` `the tool planner` prepared.
   */
  up: IAutoMovieVector3;

  /**
   * Fit and score a saw pose on the unchanged entry trunk.
   */
  fit: (pose: IToolWork) => ISawPoseFit;
}
