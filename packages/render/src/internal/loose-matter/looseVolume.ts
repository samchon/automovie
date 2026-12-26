import type { ILooseSurface } from "./ILooseSurface";
import { pointNormals } from "./pointNormals";

/** The other three corners of a tetrahedron, by the one that lies behind them. */
const FACES: readonly (readonly [behind: number, a: number, b: number, c: number])[] = [
  [0, 1, 2, 3],
  [1, 0, 2, 3],
  [2, 0, 1, 3],
  [3, 0, 1, 2],
];

/**
 * Draw a soft volume by its surface: every face that belongs to one tetrahedron alone,
 * turned away from it. A cut makes such faces inside.
 *
 * @param places Places of the points at which no tetrahedron is turned inside out.
 */
export function looseVolume(
  cells: ArrayLike<number>,
  places: ArrayLike<number>,
): ILooseSurface {
  const faces: Map<string, readonly number[] | null> = new Map();
  for (let first: number = 0; first < cells.length; first += 4)
    for (const [behind, ...corners] of FACES) {
      const face: readonly number[] = corners.map(
        (corner): number => cells[first + corner]!,
      );
      const key: string = [...face].sort((a, b): number => a - b).join(" ");
      faces.set(
        key,
        faces.has(key) ? null : outward(face, cells[first + behind]!),
      );
    }
  const triangles: readonly number[] = [...faces.values()].flatMap(
    (face): readonly number[] => face ?? [],
  );
  function outward(
    [a, b, c]: readonly number[],
    behind: number,
  ): readonly number[] {
    const [u, v, w]: readonly (readonly number[])[] = [b!, c!, behind].map(
      (point): readonly number[] =>
        [0, 1, 2].map(
          (axis): number => places[3 * point + axis]! - places[3 * a! + axis]!,
        ),
    );
    const inward: number = w![0]! * (u![1]! * v![2]! -
      u![2]! * v![1]!) +
      w![1]! * (u![2]! * v![0]! -
      u![0]! * v![2]!) +
      w![2]! * (u![0]! * v![1]! -
      u![1]! * v![0]!);
    return inward > 0 ? [a!, c!, b!] : [a!, b!, c!];
  }
  return {
    points: Uint32Array.from(
      { length: places.length / 3 },
      (_, point): number => point,
    ),
    sides: new Uint8Array(places.length / 3),
    triangles,
    across: (points): Float32Array => pointNormals(points, triangles),
    place: (
      points,
      positions,
      normals,
      across = pointNormals(points, triangles),
    ): void => {
      positions.set(points);
      normals.set(across);
    },
  };
}
