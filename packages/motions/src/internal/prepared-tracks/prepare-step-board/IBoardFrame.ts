import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

import type { Support } from "./Support";

export interface IBoardFrame {
  input?: string;
  support: Support;
  at(t: number): IAutoMovieMotionFrameSample;
}
