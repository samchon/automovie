import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { HumanPostureAt } from "./HumanPostureAt";

export interface IHumanLiveFrameReader {
  at: (before: HumanPostureAt, t: number) => IAutoMovieRigidTransform;
  sample: (before: HumanPostureAt, t: number) => IAutoMovieMotionFrameSample;
}
