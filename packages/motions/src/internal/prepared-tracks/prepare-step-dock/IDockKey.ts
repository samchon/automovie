import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** One preparation key with the two displayed carrier frames. */
export interface IDockKey {
  time: number;
  platform: IAutoMovieRigidTransform;
  deck: IAutoMovieRigidTransform;
}
