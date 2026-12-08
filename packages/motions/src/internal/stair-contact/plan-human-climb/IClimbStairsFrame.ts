import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { type IClimbStairsToesFrame } from "../IClimbStairsToesFrame";

/** The placed posture and scheduled feet shared by preparation and playback. */
export interface IClimbStairsFrame {
  placed: IAutoMovieMotionHumanPosture;
  feet: IClimbStairsToesFrame["feet"];
  root: IAutoMovieVector3;
}
