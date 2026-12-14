import type { AutoMovieCoreMotionFrame } from "@automovie/core";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { HumanPostureAt } from "./HumanPostureAt";

/** Resolve a named feature against this performer's rig. */
export interface IHumanBodyFrameReader extends AutoMovieCoreMotionFrame.IReader<HumanPostureAt> {
  type: "body";
  body: IAutoMovieMotionHumanBody;
}
