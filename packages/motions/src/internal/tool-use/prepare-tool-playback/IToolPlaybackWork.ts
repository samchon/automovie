import type { IAutoMovieVector3 } from "@automovie/interface";

/** Working face and contact constraints during prepared playback. */
export interface IToolPlaybackWork {
  /** Carry the working face through a vessel opening on both transports. */
  transportContact?: true;
  /** Wrist-local handle point when a fixed tip alone cannot define the shaft. */
  grip?: IAutoMovieVector3;
  contact: IAutoMovieVector3;
  speed: number;
  face(t: number): IAutoMovieVector3;
}
