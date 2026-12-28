import { AutoMovieGeometryVectorsOperations } from "@automovie/geometry";

const { dot } = AutoMovieGeometryVectorsOperations;

/**
 * Read the weights of the corners of a piece or a triangle at a place, by the nearest place
 * in its line or plane.
 *
 * One below 0 says that the place lies beside the cell. They are no numbers for a cell
 * without an extent.
 *
 * @param rest Three numbers for each point.
 */
export function weighCell(
  rest: ArrayLike<number>,
  corners: readonly number[],
  place: readonly number[],
): readonly number[] {
  function way(to: number): readonly [number, number, number] {
    const [a, b]: [number, number] = [3 * corners[0], 3 * corners[to]];
    return [
      rest[b] - rest[a],
      rest[b + 1] - rest[a + 1],
      rest[b + 2] - rest[a + 2],
    ];
  }
  const off: readonly number[] = place.map(
    (value, axis) => value - rest[3 * corners[0] + axis],
  );
  const u: readonly number[] = way(1);
  if (corners.length === 2) {
    const share: number = dot(off, u) / dot(u, u);
    return [1 - share, share];
  }
  const v: readonly number[] = way(2);
  const [uu, uv, vv, ou, ov]: readonly number[] = [
    dot(u, u),
    dot(u, v),
    dot(v, v),
    dot(off, u),
    dot(off, v),
  ];
  const flat: number = uu * vv - uv * uv;
  const [b, c]: [number, number] = [
    (vv * ou - uv * ov) / flat,
    (uu * ov - uv * ou) / flat,
  ];
  return [1 - b - c, b, c];
}
