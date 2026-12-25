import { AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";

/**
 * Find where a triangle is nearest to a point.
 *
 * @param places Three numbers for each point.
 * @param point Number of the point.
 * @param facets Numbers of the corners of all triangles, one triangle after the other.
 * @param facet Number of the triangle.
 * @param weights Receives the shares of its corners.
 * @returns The square of the distance.
 */
export function nearestOnFacet(
  places: Float64Array,
  point: number,
  facets: Uint32Array,
  facet: number,
  weights: Float64Array,
): number {
  const p: number = 3 * point;
  const a: number = 3 * facets[3 * facet];
  const b: number = 3 * facets[3 * facet + 1];
  const c: number = 3 * facets[3 * facet + 2];
  return AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
    places[p],
    places[p + 1],
    places[p + 2],
    places[a],
    places[a + 1],
    places[a + 2],
    places[b],
    places[b + 1],
    places[b + 2],
    places[c],
    places[c + 1],
    places[c + 2],
    weights,
  );
}
