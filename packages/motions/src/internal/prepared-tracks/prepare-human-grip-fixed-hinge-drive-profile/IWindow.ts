import type { IAutoMovieMotionProfile } from "@automovie/interface";

export interface IWindow {
  profile: IAutoMovieMotionProfile;
  start: number;
  held: number;
  end: number;
  back: number | undefined;
  duration: number;
}
