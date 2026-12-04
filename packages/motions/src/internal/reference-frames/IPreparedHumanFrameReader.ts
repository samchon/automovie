import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { HumanPostureAt } from "../../authoring/internal/HumanPostureAt";
import type { IHumanFrameReader } from "../../authoring/internal/IHumanFrameReader";

export interface IPreparedHumanFrameReader extends IHumanFrameReader {
  at: (t: number, input?: HumanPostureAt) => IAutoMovieRigidTransform;
  sample: (t: number, input?: HumanPostureAt) => IAutoMovieMotionFrameSample;
}
