import type { IAutoMovieRigSolid } from "@automovie/interface";

/**
 * Half the least side of the box around a solid in its own axes, metres. A ground has no
 * side of its own, so it answers `Infinity`.
 */
export function leastHalfOf(solid: IAutoMovieRigSolid): number {
  switch (solid.kind) {
    case "sphere":
    case "capsule":
      return solid.radius;
    case "cylinder":
      return Math.min(solid.radius, solid.halfLength);
    case "box":
      return Math.min(
        solid.halfExtents.x,
        solid.halfExtents.y,
        solid.halfExtents.z,
      );
    case "hull":
      return leastSpan(solid.points.flatMap(({ x, y, z }): readonly number[] => [x, y, z])) /
        2;
    case "mesh":
      return leastSpan(solid.positions) / 2;
    case "terrain":
      return Infinity;
  }
}

/** The least side of the box around points of three numbers each. */
function leastSpan(positions: ArrayLike<number>): number {
  const least: number[] = [Infinity, Infinity, Infinity];
  const most: number[] = [-Infinity, -Infinity, -Infinity];
  for (let at: number = 0; at < positions.length; ++at) {
    least[at % 3] = Math.min(least[at % 3]!, positions[at]!);
    most[at % 3] = Math.max(most[at % 3]!, positions[at]!);
  }
  return Math.min(...most.map((value, axis): number => value - least[axis]!));
}
