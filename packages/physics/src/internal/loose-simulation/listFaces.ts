/**
 * List what a cell can share with another one, each without one of its corners: the points of a piece of
 * a cord, the sides of a triangle, the faces of a tetrahedron.
 *
 * A point of a cord stands there twice, as a side of its mesh states it.
 */
export function listFaces(
  corners: readonly number[],
): readonly (readonly number[])[] {
  if (corners.length === 2) return corners.map((point) => [point, point]);
  return corners.map((_, without) =>
    corners.filter((_corner, k) => k !== without),
  );
}
