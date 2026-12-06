import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

import type { ITimeTravel } from "./ITimeTravel";

export interface ITimePlacement extends Pick<ITimeTravel, "type" | "time"> {
  placement: IAutoMovieMotionHumanFoot.IPlacement;
}
