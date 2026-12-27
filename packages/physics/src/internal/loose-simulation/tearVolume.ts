import type { ILooseCut } from "./ILooseCut";
import type { ILooseTension } from "./ILooseTension";
import type { ILooseVolume } from "./ILooseVolume";
import { cutAlong } from "./cutAlong";
import { listShared } from "./listShared";

/**
 * Find the shared face with the greatest opening strain from a cell drawn beyond its limit.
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
  if (![...strains.values()].some(({ strain }) => strain > most)) return null;
  let best: readonly number[] | null = null;
  let greatest: number = 0;
  for (const { corners, cells } of listShared(volume, second)) {
    const [a, b, c]: readonly number[] = corners;
    const [u, v]: readonly (readonly number[])[] = [b, c].map((to) =>
      [0, 1, 2].map((axis) => rest[3 * to + axis] - rest[3 * a + axis]),
    );
    const normal: readonly number[] = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    const square: number = normal.reduce(
      (sum, value) => sum + value * value,
      0,
    );
    if (square === 0) continue;
    for (const cell of cells) {
      const pull: ILooseTension | undefined = strains.get(parents[cell]);
      if (!pull || pull.strain <= most) continue;
      // Resolve the principal tensile strain onto the face normal on both axes.
      const along: number = normal.reduce(
        (sum, value, axis) => sum + value * pull.way[axis],
        0,
      );
      const opening: number = pull.strain * (along * along / square);
      if (opening > greatest) {
        greatest = opening;
        best = corners;
      }
    }
  }
  return best && cutAlong(best, second);
}
