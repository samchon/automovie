import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** A carrier pose at a resolved action second. */
export interface ICourseKey {
  time: number;
  pose: IAutoMovieRigidTransform;
}
