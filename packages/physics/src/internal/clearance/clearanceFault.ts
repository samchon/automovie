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
  for (const solid of [...a, ...b])
    if (solid.kind === "terrain" && solid.ground.rule.kind !== "constant" && solid.ground.rule.kind !== "plane")
      return `Solid ${solid.id} is a ground with a height rule "${solid.ground.rule.kind}", and only a constant and a plane are read.`;
  for (const first of a)
    for (const second of b) {
      if (first.kind === "terrain" && second.kind === "terrain") return `Solids ${first.id} and ${second.id} are both a ground.`;
      if (type === "apart") continue;
      if (first.kind === "terrain") return `Solid ${first.id} is a ground, which stays within nothing.`;
      if (second.kind === "terrain") return `Solid ${second.id} is a ground, which has no wall around anything.`;
      if (second.kind === "mesh" && !second.closed) return `Solid ${second.id} is an open surface, which has no inside.`;
    }
  return null;
}
