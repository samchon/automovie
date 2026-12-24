import type { IAutoMovieSceneCollision } from "@automovie/interface";

/**
 * The collision parts of an instanced batch at the settled frame, with their
 * identity and allowance.
 */
export interface ISettledCollisionInstances {
  readonly identity: string;
  readonly allowance: number | null | undefined;
  readonly parts: readonly IAutoMovieSceneCollision.IPart[];
  readonly truncated: boolean;
}
