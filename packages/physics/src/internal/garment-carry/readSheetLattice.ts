import type { AutoMovieGeometryMeshFollow } from "@automovie/geometry";

/**
 * Choose one lattice for every layer bound to the same neutral triangles.
 *
 * A cell spans the longest edge of the mesh. Allow one edge beyond a
 * straight chord when looking for a connected face. A cell corner is at
 * most one cell diagonal from a point in it. The fallback can walk that
 * far out and back on its own side. All three lengths scale with the mesh.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit) for the
 *   sparse lattice with offsets carried from the surface.
 */
export function readSheetLattice(
  { positions, indices }: AutoMovieGeometryMeshFollow.ISurface,
): Parameters<typeof AutoMovieGeometryMeshFollow.prepare>[3] {
  let square = 0;
  for (let first = 0; first < indices.length; first += 3) {
    let a = 3 * indices[first + 2]!;
    for (let k = first; k < first + 3; ++k) {
      const b = 3 * indices[k]!;
      const x = positions[a]! - positions[b]!;
      const y = positions[a + 1]! - positions[b + 1]!;
      const z = positions[a + 2]! - positions[b + 2]!;
      square = Math.max(square, x * x + y * y + z * z);
      a = b;
    }
  }
  // An empty surface carries no point. Supply the unit cell solely so
  // that the mesh operation reports the missing or collapsed face itself.
  const cell = square === 0 ? 1 : Math.sqrt(square);
  return { subject: "cloth", cell, detour: cell, home: 2 * Math.sqrt(3) * cell };
}
