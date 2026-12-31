import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import type { IClearanceSolid } from "./IClearanceSolid";

const { binary64SumProductsSign } = AutoMovieGeometryBinary64Operations;

/**
 * Find the original centre and exact axis direction of solids that turn without a change
 * of shape.
 *
 * Stores six numbers per solid `[cx, cy, cz, dx, dy, dz]` in the link's own frame so
 * centre coordinates are never rounded with `± halfLength` before collinearity checks.
 * Spheres store direction `(0, 0, 0)`. Capsules and cylinders evaluate the homogeneous
 * quaternion rotation `q · e_y · q*` with exact dyadic signs (`binary64SumProductsSign`)
 * so exact quarter-turns such as `(√½, 0, 0, √½)` map `e_y` cleanly onto cardinal axes
 * `(±1, 0, 0)`, `(0, ±1, 0)`, or `(0, 0, ±1)`, while any uncertified/tilted rotation
 * returns `null` so spin is conservatively retained.
 */
export function findOwnAxes(
  solids: readonly IClearanceSolid[],
): Float64Array | null {
  const packed: number[] = [];
  for (const { solid } of solids) {
    if (
      solid.kind !== "sphere" &&
      solid.kind !== "capsule" &&
      solid.kind !== "cylinder"
    )
      return null;
    const { position, rotation } = solid.transform;
    if (solid.kind === "sphere") {
      packed.push(position.x, position.y, position.z, 0, 0, 0);
      continue;
    }
    const { x: qx, y: qy, z: qz, w: qw } = rotation;
    // Homogeneous rotated e_y direction proportional to:
    // (2*(qx*qy - qw*qz), qw^2 + qy^2 - qx^2 - qz^2, 2*(qy*qz + qw*qx)).
    const sx = binary64SumProductsSign([[qx, qy], [-qw, qz]]);
    const sy = binary64SumProductsSign([[qw, qw], [qy, qy], [-qx, qx], [-qz, qz]]);
    const sz = binary64SumProductsSign([[qy, qz], [qw, qx]]);
    if (sx === undefined || sy === undefined || sz === undefined) return null;
    const nonZero: number = Number(sx !== 0) + Number(sy !== 0) + Number(sz !== 0);
    if (nonZero !== 1) return null;
    packed.push(position.x, position.y, position.z, sx, sy, sz);
  }
  return Float64Array.from(packed);
}
