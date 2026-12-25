import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { ICollisionPartSurface } from "./ICollisionPartSurface";

/** One part that a mesh of many parts gave when it was read. */
export interface ICollisionPartRead {
  readonly part: IAutoMovieSceneCollision.IPart;
  readonly surface: ICollisionPartSurface | undefined;
  readonly reason: string | undefined;
}
