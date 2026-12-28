import type { IAutoMovieSceneCollision } from "@automovie/interface";

import { collisionPairKey } from "./collisionPairKey";

/** Keep the declared order of the windows naming each unordered pair. */
export function indexContactAllowances(
  rows: readonly IAutoMovieSceneCollision.IAllowance[] | undefined,
): ReadonlyMap<string, readonly IAutoMovieSceneCollision.IAllowance[]> {
  const index: Map<string, IAutoMovieSceneCollision.IAllowance[]> = new Map();
  if (rows)
    for (const row of rows) {
      const key: string = collisionPairKey(row.first, row.second);
      const known: IAutoMovieSceneCollision.IAllowance[] | undefined = index.get(key);
      if (known) known.push(row);
      else index.set(key, [row]);
    }
  return index;
}
