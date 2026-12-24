import type { IAutoMovieSceneCollision } from "@automovie/interface";

/** One string for a managed group, empty for an independent part. */
export function collisionGroupKey(
  group: IAutoMovieSceneCollision.IGroup | undefined,
): string {
  return group === undefined ? "" : `${group.kind}\0${group.id}`;
}
