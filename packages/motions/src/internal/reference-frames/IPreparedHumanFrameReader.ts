import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { HumanPostureAt } from "./HumanPostureAt";
import type { IHumanFrameReader } from "./IHumanFrameReader";

/** A frame reader that also places and samples the frame at a time. */
export interface IPreparedHumanFrameReader extends IHumanFrameReader {
  at: (t: number, input?: HumanPostureAt) => IAutoMovieRigidTransform;
  sample: (t: number, input?: HumanPostureAt) => IAutoMovieMotionFrameSample;
}
