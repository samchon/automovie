import type {
  IAutoMovieMotionHumanDefault,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanTraceSize } from "../../trace-placement/IHumanTraceSize";

export interface IHumanTraceTimedBase {
  points: readonly IAutoMovieVector3[];
  pivot: IAutoMovieVector3;
  size: IHumanTraceSize;
  uses: readonly IAutoMovieMotionHumanDefault.IUse[];
  local: (t: number) => IAutoMovieVector3;
}
