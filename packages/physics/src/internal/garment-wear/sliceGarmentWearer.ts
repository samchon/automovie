import { AutoMovieGeometryDisjointSetOperations } from "@automovie/geometry";

const findDisjointSet = AutoMovieGeometryDisjointSetOperations.findDisjointSet;
const joinDisjointSet = AutoMovieGeometryDisjointSetOperations.joinDisjointSet;

/**
 * Cut a surface by a plane.
 *
 * @param normal Unit normal of the plane.
 * @returns `XYZ` triples of each connected outline, in no order along it.
 */
export function sliceGarmentWearer(
  { positions, indices }: { positions: ArrayLike<number>; indices: ArrayLike<number> },
  origin: readonly [number, number, number],
  normal: readonly [number, number, number],
): number[][] {
  const count: number = positions.length / 3;
  const heights: Float64Array = new Float64Array(count);
  const level: number = origin[0] * normal[0] +
    origin[1] * normal[1] +
    origin[2] * normal[2];
  for (let i: number = 0, k: number = 0; i < count; ++i, k += 3)
    heights[i] = positions[k]! * normal[0] + positions[k + 1]! * normal[1] +
      positions[k + 2]! * normal[2] - level;
  // One point on each edge that the plane crosses. A face joins its two.
  const ids: Map<number, number> = new Map();
  const points: number[] = [];
  const parent: number[] = [];
  const cross = (a: number, b: number): number => {
    const key: number = a < b ? a * count + b : b * count + a;
    const known: number | undefined = ids.get(key);
    if (known !== undefined) return known;
    const id: number = parent.length;
    const share: number = heights[a]! / (heights[a]! - heights[b]!);
    for (let k: number = 0; k < 3; ++k)
      points.push(positions[3 * a + k]! + share * (positions[3 * b + k]! - positions[3 * a + k]!));
    parent.push(id);
    ids.set(key, id);
    return id;
  };
  for (let f: number = 0; f < indices.length; f += 3) {
    const a: number = indices[f]!;
    const b: number = indices[f + 1]!;
    const c: number = indices[f + 2]!;
    const above: boolean = heights[a]! >= 0;
    if (above === heights[b]! >= 0 && above === heights[c]! >= 0) continue;
    // The corner alone on its side of the plane.
    const [alone, next, last] = above !== heights[b]! >= 0 && above !== heights[c]! >= 0
      ? [a, b, c]
      : above === heights[b]! >= 0
        ? [c, a, b]
        : [b, c, a];
    joinDisjointSet(parent, cross(alone, next), cross(alone, last));
  }
  const outlines: Map<number, number[]> = new Map();
  for (let id: number = 0; id < parent.length; ++id) {
    const root: number = findDisjointSet(parent, id);
    const outline: number[] = outlines.get(root) ?? [];
    outlines.set(root, outline);
    outline.push(points[3 * id]!, points[3 * id + 1]!, points[3 * id + 2]!);
  }
  return [...outlines.values()];
}
