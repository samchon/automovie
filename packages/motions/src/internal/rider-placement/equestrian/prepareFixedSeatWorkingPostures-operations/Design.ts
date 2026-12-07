import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { Alternatives } from "./Alternatives";

export type Design = (
  posture: IAutoMovieMotionHumanPosture,
  frame: IAutoMovieRigidTransform,
) => Alternatives;
