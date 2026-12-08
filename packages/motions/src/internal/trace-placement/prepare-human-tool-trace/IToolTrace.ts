import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTrace,
} from "@automovie/interface";

import type { IToolTraceClock } from "./IToolTraceClock";

export interface IToolTrace {
  effector: IAutoMovieMotionHumanEffectorHeld;
  path: IAutoMovieMotionHumanTrace.IPath;
  frame: IAutoMovieMotionFrameTarget;
  start: number;
  clock: IToolTraceClock;
  elbow?: IAutoMovieMotionHumanReach.IElbow;
  command: string;
}
