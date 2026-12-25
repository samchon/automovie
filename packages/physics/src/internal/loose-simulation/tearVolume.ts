import type { ILooseCut } from "./ILooseCut";
import type { ILooseTension } from "./ILooseTension";
import type { ILooseVolume } from "./ILooseVolume";
import { cutAlong } from "./cutAlong";
import { listShared } from "./listShared";

/**
 * Find where a volume tears: at a face of the tetrahedron that is drawn farthest, the one that lies most
 * across the pull.
 *
 * It opens between its cells and makes no new points, so the tear is as fine as the volume is
 * divided. One face opens nothing by itself. The next step goes on beside it, until they part something.
 *
 * @param strains How far each cell of the rig is drawn.
 * @param most Strain that the volume bears.
 * @returns `null` when it holds.
 */
export function tearVolume(
  volume: ILooseVolume,
  strains: ReadonlyMap<number, ILooseTension>,
  most: number,
  second: number,
): ILooseCut | null {
  const { mesh: { parents }, rest } = volume;
  const drawn: readonly (readonly [number, ILooseTension])[] = [...strains]
    .filter(([, { strain }]) => strain > most)
    .sort(([, a], [, b]) => b.strain - a.strain);
  if (drawn.length === 0) return null;
  const shared = listShared(volume, second);
  for (const [parent, { way }] of drawn) {
    let best: { readonly corners: readonly number[]; readonly across: number } | null = null;
    for (const { corners, cells } of shared) {
      if (!cells.some((cell) => parents[cell] === parent)) continue;
      const [a, b, c]: readonly number[] = corners;
      const [u, v]: readonly (readonly number[])[] = [b, c].map((to) =>
        [0, 1, 2].map((axis) => rest[3 * to + axis] - rest[3 * a + axis]),
      );
      const normal: readonly number[] = [
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
      ];
      const [size, along]: readonly number[] = [normal, way].map((other) =>
        normal.reduce((sum, value, axis) => sum + value * other[axis], 0),
      );
      const across: number = Math.abs(along) / Math.sqrt(size);
      if (!best || across > best.across) best = { corners, across };
    }
    if (best) return cutAlong(best.corners, second);
  }
  return null;
}
