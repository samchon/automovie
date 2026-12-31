import { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";

const ZERO = new Float64Array(3);

/**
 * Project onto the three slabs of a box or the caps and axis of a cylinder.
 * Turn a point of each plane and two independent tangents on the same grid
 * as the query. This preserves incidence even for a slab of zero thickness.
 */
export function projectSlabCorner(
  wall: Extract<IAutoMovieRigSolid, { kind: "box" | "cylinder" }>,
  vertex: Float64Array,
  centre: Float64Array | undefined,
  radius: number,
  places: Float64Array,
  atA: number,
  atB: number,
  turns?: Float64Array,
): { projection: AutoMovieGeometrySeparationOperations.ISphereSeparationGrid; direct: boolean } {
  const { position, rotation: q } = wall.transform;
  const cylinder = wall.kind === "cylinder";
  const half = cylinder ? { x: 0, y: wall.halfLength, z: 0 } : wall.halfExtents;
  const offsets = Float64Array.of(
    1, 0, 0, 0, 1, 0, 0, 0, 1,
    half.x, 0, 0, 0, half.y, 0, 0, 0, half.z,
  );
  const { grid, scale } = AutoMovieGeometrySeparationOperations.sphereSeparationGrid(
    places, atB, places, atA, ZERO, 0, vertex, 0, cylinder ? wall.radius : 0, radius,
    false, Float64Array.of(position.x, position.y, position.z), centre, offsets,
    undefined, undefined, q.x || q.y || q.z ? Float64Array.of(q.x, q.y, q.z, q.w) : undefined, turns,
  );
  const start = grid.length - offsets.length;
  for (let i = 0; i < offsets.length; ++i)
    grid[start + i] = grid[start + i]! - grid[3 + i % 3]!;
  let best: AutoMovieGeometrySeparationOperations.ISphereSeparationGrid | undefined;
  for (let axis = cylinder ? 1 : 0; axis < (cylinder ? 2 : 3); ++axis) {
    const a = start + 3 * ((axis + 1) % 3);
    const b = start + 3 * ((axis + 2) % 3);
    const n = [cross(1, 2), cross(2, 0), cross(0, 1)];
    let width = 0n;
    for (let k = 0; k < 3; ++k) width += n[k]! * grid[start + 9 + 3 * axis + k]!;
    const along = dot(n);
    if (along < 0n) for (let k = 0; k < 3; ++k) n[k] = -n[k]!;
    const margin = width - (along < 0n ? -along : along);
    const norm = n[0]! * n[0]! + n[1]! * n[1]! + n[2]! * n[2]!;
    const r = grid[2]! * norm;
    const candidate: AutoMovieGeometrySeparationOperations.ISphereSeparationGrid = {
      grid: [1n, r, 0n], scale, denominator: norm, radius: r, squared: margin * margin * norm,
      interior: margin < 0n, ...(margin === 0n && { direction: n }),
    };
    if (best && AutoMovieGeometrySeparationOperations.compareSeparationGaps(candidate, best) >= 0) continue;
    best = candidate;
    for (let k = 0; k < 3; ++k) {
      const p = grid[6 + k]! * norm;
      best.grid[3 + k] = p;
      best.grid[6 + k] = p + n[k]! * margin;
    }

    function cross(i: number, j: number): bigint {
      return grid[a + i]! * grid[b + j]! - grid[a + j]! * grid[b + i]!;
    }
  }
  if (cylinder) {
    // A radial margin is the negative of the distance to the axis
    // with signed growth. Compare it to the cap before rounding either.
    const n = grid.slice(start + 3, start + 6);
    const norm = n[0]! * n[0]! + n[1]! * n[1]! + n[2]! * n[2]!;
    const along = dot(n);
    let squared = 0n;
    for (let k = 0; k < 3; ++k) {
      const p = grid[6 + k]! * norm;
      const foot = grid[3 + k]! * norm + n[k]! * along;
      grid[3 + k] = p;
      grid[6 + k] = foot;
      squared += (p - foot) * (p - foot);
    }
    const r = grid[1]! * norm;
    grid[1] = -grid[2]! * norm;
    grid[2] = r;
    grid.length = 9;
    const side: AutoMovieGeometrySeparationOperations.ISphereSeparationGrid = {
      grid, scale, squared, denominator: norm, radius: grid[1]! + r,
      ...(squared === 0n && { direction: n[0] || n[1] ? [-n[1]!, n[0]!, 0n] : [-1n, 0n, 0n] }),
    };
    if (AutoMovieGeometrySeparationOperations.compareSeparationGaps({ ...side, interior: true, radius: -side.radius }, best!) <= 0)
      return { projection: side, direct: false };
  }
  return { projection: best!, direct: true };

  function dot(n: readonly bigint[]): bigint {
    let result = 0n;
    for (let k = 0; k < 3; ++k) result += n[k]! * (grid[6 + k]! - grid[3 + k]!);
    return result;
  }
}
