import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanToolWork,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanToolWork } from "./IHumanToolWork";
import type { IToolGripPose } from "./IToolGripPose";
import type { IToolWork } from "./IToolWork";

/** Prepared geometry and turning input for a tool cycle. */
export interface IPreparedToolCycle {
  /**
   * The `kind` `the tool planner` prepared.
   */
  kind: IAutoMovieMotionHumanToolWork.Kind;

  /**
   * The `turn` `the tool planner` prepared.
   */
  turn:
    | ((degrees: number) => IToolGripPose)
    | undefined;

  /**
   * The `pose` `the tool planner` prepared.
   */
  pose: IToolWork;

  /**
   * The body's forearm length, metres.
   */
  m: Pick<IAutoMovieMotionHumanBody["measure"], "forearm">;

  /**
   * The `work` `the tool planner` prepared.
   */
  work: IHumanToolWork;

  /**
   * The `forward` `the tool planner` prepared.
   */
  forward: IAutoMovieVector3;

  /**
   * The `left` `the tool planner` prepared.
   */
  left: IAutoMovieVector3;
}
