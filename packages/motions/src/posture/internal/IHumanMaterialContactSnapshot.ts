import type {
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type {
  IHumanPerformancePropSnapshot,
} from "../../perform/internal/HumanPerformancePropSnapshot";

export interface IHumanMaterialContactSnapshot {
  frame: IAutoMovieRigidTransform;
  posed: IAutoMovieMotionHumanPropReader.ISnapshot["posed"] | undefined;
  placed: IHumanPerformancePropSnapshot | undefined;
}
