import type {
  IAutoMovieAffordance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanPerformancePropSnapshot } from "./IHumanPerformancePropSnapshot";

export interface IHumanPerformancePropMaterial {
  fixed: boolean;
  snapshot: (t: number) => IHumanPerformancePropSnapshot;
  prepareSite: (
    id: string,
  ) => (
    t: number,
    sampled?: IHumanPerformancePropSnapshot,
    named?: IAutoMovieAffordance,
  ) => IAutoMovieRigidTransform;
}
