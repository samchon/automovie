import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { ICollisionPartSurface } from "./ICollisionPartSurface";

/**
 * The collision parts of an instanced batch at the settled frame, with their
 * identity and allowance.
 */
export interface ISettledCollisionInstances {
  readonly identity: string;
  readonly allowance: number | null | undefined;

  /** Each part with its surface, which is a fixed snapshot that charges no reader. */
  readonly parts: readonly {
    readonly part: IAutoMovieSceneCollision.IPart;
    readonly surface: ICollisionPartSurface | undefined;
  }[];
  readonly truncated: boolean;
}
