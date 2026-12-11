import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameSample,
  IAutoMovieRigidTransform,
  IAutoMovieResult,
} from "@automovie/interface";

import type { HumanPostureAt } from "./HumanPostureAt";
import type { IHumanFrameReader } from "./IHumanFrameReader";

/** A frame reader that also places and samples the frame at a time. */
export interface IPreparedHumanFrameReader extends IHumanFrameReader {
  at: (t: number, input?: HumanPostureAt) => IAutoMovieRigidTransform;
  atResult: (t: number, input?: HumanPostureAt) => IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null>;
  sample: (t: number, input?: HumanPostureAt) => IAutoMovieMotionFrameSample;
  sampleResult: (t: number, input?: HumanPostureAt) => IAutoMovieResult<IAutoMovieMotionFrameSample, IAutoMovieMotionError, null>;
}
