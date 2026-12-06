import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSit,
  IAutoMovieVector3,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * Descent geometry and the seat approach's offset on the action clock.
 */
export interface ISeatDescent {
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>;
  start: IAutoMovieVector3;
  goal: IAutoMovieVector3;
  yaw0: number;
  across: number;
  contact: number;
  descent: number;
  duration: number;
  prefix: number;
  lowered(t: number, back: number): IAutoMovieMotionHumanPosture;
}
