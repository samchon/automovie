import {
  AutoMovieGeometryBinary64Operations,
  type AutoMovieGeometrySeparationOperations,
} from "@automovie/geometry";

import type { IClearanceSurface } from "./IClearanceSurface";
import { insideSurface } from "./insideSurface";
import { placeMeshPoint } from "./placeMeshPoint";

/**
 * Resolve the side of a closed mesh when rounding the centre can move it
 * through a face. Solve for its local coordinates as three determinant
 * ratios, so the ray uses the same placed geometry as the projection.
 */
export function insidePlacedSurface(
  surface: IClearanceSurface,
  at: number,
  ball: AutoMovieGeometrySeparationOperations.ISeparationCore,
  from: number,
  places: Float64Array,
  point: Float64Array,
  error: number,
  stack: number[],
  frame: AutoMovieGeometrySeparationOperations.ISphereSeparationGrid | undefined,
  turned?: (start: number) => bigint[],
): boolean {
  const { tree } = surface;
  const grid = frame ? frame.grid.slice() : placeMeshPoint(surface, at, ball, from, places).grid;
  const u = grid.length - 9, v = u + 3, w = v + 3;
  for (const start of [6, u, v, w])
    for (let k = 0; k < 3; ++k) grid[start + k] = grid[start + k]! - grid[3 + k]!;
  const unit = determinant(u, v, w);
  const origin = [determinant(6, v, w), determinant(u, 6, w), determinant(u, v, 6)];
  return insideSurface(tree, point[0]!, point[1]!, point[2]!, stack, { error, crosses });

  function determinant(i: number, j: number, k: number): bigint {
    return grid[i]! * (grid[j + 1]! * grid[k + 2]! - grid[j + 2]! * grid[k + 1]!) +
      grid[i + 1]! * (grid[j + 2]! * grid[k]! - grid[j]! * grid[k + 2]!) +
      grid[i + 2]! * (grid[j]! * grid[k + 1]! - grid[j + 1]! * grid[k]!);
  }

  function crosses(start: number): boolean {
    const p = turned ? turned(start) : AutoMovieGeometryBinary64Operations.finiteBinary64Grid([1, ...tree.subarray(start, start + 9)]);
    for (let i = 1; i <= 9; ++i) p[i] = p[i]! * unit - origin[(i - 1) % 3]! * p[0]!;
    // Signed areas in the YZ projection. Use the same half-open edge
    // rule as insideSurface, including a ray on a shared edge or vertex.
    const ab = p[2]! * p[6]! - p[3]! * p[5]!;
    const bc = p[5]! * p[9]! - p[6]! * p[8]!;
    const ca = p[8]! * p[3]! - p[9]! * p[2]!;
    const a = p[2]! <= 0n, b = p[5]! <= 0n, c = p[8]! <= 0n;
    const first = a !== b && (a ? ab < 0n : ab > 0n);
    const second = b !== c && (b ? bc < 0n : bc > 0n);
    const third = c !== a && (c ? ca < 0n : ca > 0n);
    if (first === (second !== third)) return false;
    return (ab + bc + ca) * (p[1]! * bc + p[4]! * ca + p[7]! * ab) > 0n;
  }
}
