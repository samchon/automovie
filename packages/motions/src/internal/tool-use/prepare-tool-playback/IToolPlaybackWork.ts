import type { IAutoMovieVector3 } from "@automovie/interface";

/** Working face and contact constraints during prepared playback. */
export interface IToolPlaybackWork {
  contact: IAutoMovieVector3;
  speed: number;
  face(t: number): IAutoMovieVector3;
}
