import { AutoMovieGeometryConvexHullOperations as Hull } from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";

import { measureVolume } from "./measureVolume";

/** Measure displacement without placing the solid or computing its projected area. */
export function measureSolid(
  solid: IAutoMovieRigSolid,
  centre: boolean,
): {
  readonly volume: number;
  readonly positions?: ArrayLike<number>;
  readonly indices?: ArrayLike<number>;
  readonly middle?: readonly [number, number, number];
} {
  if (solid.kind === "terrain" || (solid.kind === "mesh" && !solid.closed))
    return { volume: 0 };
  if (solid.kind === "box") {
    const { x, y, z } = solid.halfExtents;
    return { volume: 8 * x * y * z };
  }
  if (solid.kind === "sphere" || solid.kind === "capsule" || solid.kind === "cylinder") {
    const { radius } = solid;
    const area = Math.PI * radius * radius;
    if (solid.kind === "sphere") return { volume: (4 / 3) * area * radius };
    const round = solid.kind === "capsule" ? radius : 0;
    return { volume: area * (2 * solid.halfLength + (4 / 3) * round) };
  }
  const positions = solid.kind === "mesh"
    ? solid.positions
    : Hull.readPhysicalShapeHull(solid).faces.flatMap(({ loop }) =>
        loop.slice(2).flatMap((corner, index) =>
          [loop[0], loop[index + 1], corner].flatMap(({ x, y, z }) => [x, y, z]),
        ),
      );
  const indices = solid.kind === "mesh" ? solid.indices : undefined;
  const [volume, x, y, z] = measureVolume(positions, indices, centre);
  return centre
    ? { volume, positions, ...(indices && { indices }), middle: [x, y, z] }
    : { volume };
}
