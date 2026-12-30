import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometrySeparationOperations,
  AutoMovieGeometryTriangleGeometryOperations,
} from "@automovie/geometry";
import type { IAutoMovieRigSolidMesh } from "@automovie/interface";

import type { IIndexedCorners } from "./IIndexedCorners";

/**
 * Turn the corners into the link axes without adding the solid translation.
 * Keeping the translation separate preserves short edges and their incidence. A
 * triangle without an area has no side and is left out: its edges belong to its
 * neighbours too.
 */
export function placeSurfaceCorners(
  { transform, positions, indices }: IAutoMovieRigSolidMesh,
): IIndexedCorners {
  const { rotation } = transform;
  const { x, y, z, w } = rotation;
  const turned = x !== 0 || y !== 0 || z !== 0;
  const placed = turned ? new Float64Array(positions.length) : positions;
  if (turned) {
    // The cross products of an exact axis permutation can lose even a
    // whole edge. Turn each indexed vertex once on Geometry's grid and
    // round only the resulting coordinates. Bound scratch by a block.
    const pose = Float64Array.of(0, 0, 0, x, y, z, w);
    const unit = { significand: 1n, exponent: 0 };
    const end = positions.length - positions.length % 3;
    for (let at = 0; at < end; at += 3 * 256) {
      const block = positions.subarray(at, Math.min(at + 3 * 256, end));
      const { grid, scale } = AutoMovieGeometrySeparationOperations.sphereSeparationGrid(
        pose, 0, pose, 0, pose, 0, pose, 0, 0, 0, false, undefined, undefined, block,
      );
      for (let i = 0; i < block.length; ++i) {
        const value = grid[grid.length - block.length + i]!;
        const magnitude = AutoMovieGeometryBinary64Operations.roundDyadicQuotient(
          { significand: value < 0n ? -value : value, exponent: scale }, unit,
        );
        placed[at + i] = value < 0n ? -magnitude : magnitude;
      }
    }
  }
  const corners: Float64Array = new Float64Array(3 * indices.length);
  const source = turned ? new Uint32Array(Math.floor(indices.length / 3)) : undefined;
  let size: number = 0;
  let largest = 0;
  for (let at: number = 0; at + 2 < indices.length; at += 3) {
    // Test the original triangle. A rigid turn preserves its area, while
    // subtracting rounded turned positions can change its rank.
    const a = 3 * indices[at]!, b = 3 * indices[at + 1]!, c = 3 * indices[at + 2]!;
    if (Math.max(a, b, c) + 2 >= positions.length ||
      !AutoMovieGeometryTriangleGeometryOperations.hasTriangleArea(positions, a, b, c)) continue;
    if (source) source[size / 9] = at;
    for (let corner = 0; corner < 3; ++corner) {
      const start = 3 * indices[at + corner]!;
      for (let axis = 0; axis < 3; ++axis) {
        const coordinate = placed[start + axis]!;
        corners[size + 3 * corner + axis] = coordinate;
        if (source) largest = Math.max(largest, Math.abs(coordinate));
      }
    }
    size += 9;
  }
  const packed = size === corners.length ? corners : corners.slice(0, size);
  if (!source) return packed;
  // One rounding per coordinate from the exact grid. Twice the largest
  // coordinate error bounds the vector displacement, including subnormals.
  const turnError = 2 * (Number.EPSILON * largest + Number.MIN_VALUE);
  return Object.assign(packed, {
    source: source.subarray(0, size / 9),
    mesh: { positions, indices, turns: Float64Array.of(x, y, z, w), turnError },
  });
}
