import { AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";

const { closestPointOnTriangle } = AutoMovieGeometryTriangleGeometryOperations;

/**
 * Measure a point against one face of a surface.
 *
 * @param shares Receives the barycentric shares of the nearest place.
 * @returns The squared distance.
 */
export function measureGarmentFace(
  indices: ArrayLike<number>, positions: ArrayLike<number>, face: number,
  x: number, y: number, z: number, shares: Float64Array,
): number {
  const [a, b, c] = [
    3 * indices[3 * face]!,
    3 * indices[3 * face + 1]!,
    3 * indices[3 * face + 2]!,
  ];
  return closestPointOnTriangle(
    x,
    y,
    z,
    positions[a]!,
    positions[a + 1]!,
    positions[a + 2]!,
    positions[b]!,
    positions[b + 1]!,
    positions[b + 2]!,
    positions[c]!,
    positions[c + 1]!,
    positions[c + 2]!,
    shares,
  );
}
