import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometrySeparationOperations,
  AutoMovieGeometryTriangleGeometryOperations,
} from "@automovie/geometry";

import type { IClearanceSurface } from "./IClearanceSurface";
import { placeMeshPoint } from "./placeMeshPoint";

const ZERO = new Float64Array(3);
const AXES = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);

/**
 * Compose both turns on exact grids once for a ball query. The rounded
 * tree still orders and screens faces. Only surviving faces need the
 * original vertices, in the same order as their packed triangles.
 */
export function placeMeshProjection(
  surface: IClearanceSurface,
  at: number,
  ball: AutoMovieGeometrySeparationOperations.ISeparationCore,
  from: number,
  places: Float64Array,
) {
  const { solid, tree: { source } } = surface;
  if (!source || solid.kind !== "mesh") return undefined;
  const { positions, indices, transform: { rotation } } = solid;
  const pose = Float64Array.of(0, 0, 0, rotation.x, rotation.y, rotation.z, rotation.w);
  const local = AutoMovieGeometrySeparationOperations.sphereSeparationGrid(
    pose, 0, pose, 0, ZERO, 0, ZERO, 0, 0, 0, false, undefined, undefined, AXES,
  );
  const frame = placeMeshPoint(surface, at, ball, from, places);
  const axes = frame.grid.slice(-9).map((v, i) => v - frame.grid[3 + i % 3]!);
  const turn = local.grid.slice(-9);
  const values = new Array<number>(10);
  values[0] = 1;
  return { project, corners, frame };

  // Local coordinates in the tree's axes, with a common unit in slot 0.
  function corners(index: number): bigint[] {
    const first = source![index]!;
    for (let j = 0; j < 3; ++j) {
      const start = 3 * indices[first + j]!;
      for (let k = 0; k < 3; ++k) values[1 + 3 * j + k] = positions[start + k]!;
    }
    const p = AutoMovieGeometryBinary64Operations.finiteBinary64Grid(values);
    p[0] = p[0]! << BigInt(-local.scale);
    for (let i = 1; i < 10; i += 3) rotate(p, i, turn);
    return p;
  }

  function project(index: number): AutoMovieGeometrySeparationOperations.ISphereSeparationGrid {
    const p = corners(index);
    const unit = p[0]!;
    const edges = new Array<bigint>(10);
    edges[9] = 1n;
    for (let i = 1; i < 10; i += 3) rotate(p, i, axes);
    for (let k = 0; k < 3; ++k) {
      edges[k] = (frame.grid[6 + k]! - frame.grid[3 + k]!) * unit - p[1 + k]!;
      edges[3 + k] = p[4 + k]! - p[1 + k]!;
      edges[6 + k] = p[7 + k]! - p[1 + k]!;
    }
    const { divisor, residual, s, t } = AutoMovieGeometryTriangleGeometryOperations.projectTriangleGrid(edges);
    const denominator = divisor * unit;
    const grid = [1n, frame.grid[2]! * denominator, 0n];
    for (let k = 0; k < 3; ++k) {
      grid[3 + k] = frame.grid[6 + k]! * denominator;
      grid[6 + k] = frame.grid[3 + k]! * denominator +
        p[1 + k]! * divisor + s * edges[3 + k]! + t * edges[6 + k]!;
    }
    // At a point on the sheet the two radii give no normal. Use the
    // same inward-facing cross product as a reversed sphere projection.
    return {
      grid, denominator, squared: residual * divisor, scale: frame.scale, radius: grid[1]!,
      ...(residual === 0n && { direction: [
        edges[5]! * edges[7]! - edges[4]! * edges[8]!,
        edges[3]! * edges[8]! - edges[5]! * edges[6]!,
        edges[4]! * edges[6]! - edges[3]! * edges[7]!,
      ] }),
    };
  }
}

function rotate(p: bigint[], at: number, axes: readonly bigint[]): void {
  const x = p[at]!, y = p[at + 1]!, z = p[at + 2]!;
  for (let k = 0; k < 3; ++k)
    p[at + k] = axes[k]! * x + axes[3 + k]! * y + axes[6 + k]! * z;
}
