import type { IAutoMovieSceneCollision } from "@automovie/interface";

import { beforeAllowanceEnd } from "./beforeAllowanceEnd";
import { collisionPairKey } from "./collisionPairKey";

/**
 * Bring film-clock role permissions onto a layer's clock at a placed sample
 * or certified motion cell. An authored layer window remains authoritative
 * for its pair.
 */
export function contactAllowancesAtLayer(
  local: readonly IAutoMovieSceneCollision.IAllowance[] | undefined,
  film: readonly IAutoMovieSceneCollision.IAllowance[] | undefined,
  offset: number,
  firstSecond: number,
  lastSecond: number = firstSecond,
): readonly IAutoMovieSceneCollision.IAllowance[] {
  const authored: readonly IAutoMovieSceneCollision.IAllowance[] = local ?? [];
  if (!film?.length) return authored;
  const active: Set<string> = new Set();
  for (const named of authored)
    if (named.startSeconds <= lastSecond && beforeAllowanceEnd(named, firstSecond))
      active.add(collisionPairKey(named.first, named.second));
  return [
    ...authored,
    ...film.filter(({ first, second }) =>
      !active.has(collisionPairKey(first, second)),
    ).map((role) =>
      offset === 0 ? role : {
        ...role,
        startSeconds: role.startSeconds + offset,
        endSeconds: role.endSeconds + offset,
      },
    ),
  ];
}
