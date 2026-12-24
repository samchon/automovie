import type { IAutoMovieSceneCollision } from "@automovie/interface";

/** Whether an allowance names two parts, in either order. */
export function isPairAllowance(
  entry: IAutoMovieSceneCollision.IAllowance,
  first: string,
  second: string,
): boolean {
  return (
    (entry.first === first && entry.second === second) ||
    (entry.first === second && entry.second === first)
  );
}
