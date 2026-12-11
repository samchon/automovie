import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { HumanPostureAt } from "./HumanPostureAt";
import type { IPreparedHumanFrameReader } from "./IPreparedHumanFrameReader";

export interface IHumanLiveFrameReader {
  at: (before: HumanPostureAt, t: number) => IAutoMovieRigidTransform;
  atResult: (before: HumanPostureAt, t: number) => ReturnType<IPreparedHumanFrameReader["atResult"]>;
  sample: (before: HumanPostureAt, t: number) => IAutoMovieMotionFrameSample;
  sampleResult: (before: HumanPostureAt, t: number) => ReturnType<IPreparedHumanFrameReader["sampleResult"]>;
}
