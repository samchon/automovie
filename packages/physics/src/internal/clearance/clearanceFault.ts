import type { IAutoMovieRigSolid } from "@automovie/interface";

/**
 * Say why two links have no distance, as a sentence, or `null` when each pair of their
 * solids has one.
 *
 * @param type Whether they stay apart or `a` stays within `b`.
 */
export function clearanceFault(
  type: "apart" | "inside",
  a: readonly IAutoMovieRigSolid[],
  b: readonly IAutoMovieRigSolid[],
): string | null {
  if (!a.length || !b.length) return null;
  // A ground in the first row is tested against the first wall. Otherwise
  // every bad wall is already found in that row, before any later ground.
  if (type === "inside" && a[0]!.kind !== "terrain")
    for (const wall of b) {
      const { kind } = wall;
      if (kind === "terrain")
        return `Solid ${wall.id} is a ground, which has no wall around anything.`;
      if (kind === "mesh" && !wall.closed)
        return `Solid ${wall.id} is an open surface, which has no inside.`;
    }
  const first = a.find((solid) => solid.kind === "terrain");
  if (!first) return null;
  const second = type === "inside"
    ? b[0]
    : b.find((solid) => solid.kind === "terrain");
  if (second?.kind === "terrain")
    return `Solids ${first.id} and ${second.id} are both a ground.`;
  if (type === "inside")
    return `Solid ${first.id} is a ground, which stays within nothing.`;
  return null;
}
