import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

export interface IPrepareHumanClearanceSubjectsObstaclesPrism {
  shapes: IAutoMovieMotionHumanColliders.IFramed["shapes"];
  read: (t: number) => IAutoMovieMotionHumanColliders.IExternal;
}
