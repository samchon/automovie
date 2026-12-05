import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";
import { HUMAN_ACTION_PLACEMENT } from "./HUMAN_ACTION_PLACEMENT";
import type { IHumanActionEventPlacement } from "./IHumanActionEventPlacement";

/** A segment that can carry its own recorded placement. */
export interface IRecordedHumanActionSegment extends IAutoMovieMotionHumanSegment {
  [HUMAN_ACTION_PLACEMENT]?: IHumanActionEventPlacement;
}
