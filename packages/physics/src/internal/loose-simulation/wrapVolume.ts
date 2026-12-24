import type { ILooseVolume } from "./ILooseVolume";
import { keyOfFace } from "./keyOfFace";

/** The four sides of a tetrahedron whose corners turn as a right hand does, each seen from outside. */
const SIDES: readonly (readonly [number, number, number])[] = [
  [0, 2, 1],
  [0, 1, 3],
  [1, 2, 3],
  [2, 0, 3],
];

/**
 * List the triangles around a volume, seen from outside: the sides that belong to one tetrahedron alone.
 *
 * @returns Three points of the volume for each, in its own numbers.
 */
export function wrapVolume(
  { count, mesh: { cells, parents }, rest, sizes }: Pick<ILooseVolume, "count" | "mesh" | "rest" | "sizes">,
): readonly (readonly number[])[] {
  const sides: Map<number, readonly number[] | null> = new Map();
  for (let cell: number = 0; cell < parents.length; ++cell) {
    if (!(sizes[cell] > 0)) continue;
    const corners: readonly number[] = [
      ...cells.subarray(4 * cell, 4 * cell + 4),
    ];
    const [u, v, w]: readonly (readonly number[])[] = [1, 2, 3].map((corner) =>
      [0, 1, 2].map(
        (axis) => rest[3 * corners[corner] + axis] - rest[3 * corners[0] + axis],
      ),
    );
    const right: boolean =
      u[0] * (v[1] * w[2] - v[2] * w[1]) +
        u[1] * (v[2] * w[0] - v[0] * w[2]) +
        u[2] * (v[0] * w[1] - v[1] * w[0]) >
      0;
    for (const [a, b, c] of SIDES) {
      const own: readonly number[] = (right ? [a, b, c] : [a, c, b]).map(
        (corner) => corners[corner],
      );
      const key: number = keyOfFace(own, count);
      sides.set(key, sides.has(key) ? null : own);
    }
  }
  return [...sides.values()].flatMap((side) => (side ? [side] : []));
}
