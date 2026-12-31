import type { IAutoMovieSceneCollision } from "@automovie/interface";

export function activeAllowances(
  rows: readonly IAutoMovieSceneCollision.IAllowance[],
  seconds: number,
): ReadonlyMap<string, ReadonlyMap<string, number>> {
  const depths: Map<string, Map<string, number>> = new Map();
  for (const row of rows) {
    if (row.startSeconds > seconds ||
        (seconds >= row.endSeconds &&
          !(row.endInclusive === true &&
          seconds === row.endSeconds)) ||
        row.firstJoints !== undefined || row.secondJoints !== undefined) continue;
    const [a, b] = row.first < row.second
      ? [row.first, row.second]
      : [row.second, row.first];
    let map: Map<string, number> | undefined = depths.get(a);
    if (!map) depths.set(a, map = new Map());
    map.set(b, Math.min(map.get(b) ?? Infinity, row.maxPenetration));
  }
  return depths;
}
