import type { ILooseCut } from "./ILooseCut";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseTension } from "./ILooseTension";
import { cutAlong } from "./cutAlong";
import { listShared } from "./listShared";

/**
 * Find what tears along the lines on which a part is weaker, such as a perforation.
 *
 * What two cells share belongs to such a line when all its points do, also points that came between those that the
 * rig names. All of it that is drawn too far opens at once, because the line is known beforehand.
 *
 * @param strains How far each cell of the rig is drawn.
 */
export function tearWeaker(
  matter: ILooseMatter,
  strains: ReadonlyMap<number, ILooseTension>,
  second: number,
): readonly ILooseCut[] {
  const { declared: { weaker = [] }, mesh: { count, points, weights, parents } } = matter;
  let most: number = 0;
  for (const { strain } of strains.values()) most = Math.max(most, strain);
  const lines = weaker.filter(({ breaks }) => most > breaks);
  if (lines.length === 0) return [];
  /** Points of the mesh on each line. */
  const members: readonly Uint8Array[] = lines.map(({ points: named }) => {
    const own: ReadonlySet<number> = new Set(named);
    return Uint8Array.from({ length: count }, (_, point) =>
      Number(
        [0, 1, 2].every(
          (k) => weights[3 * point + k] === 0 || own.has(points[3 * point + k]),
        ),
      ),
    );
  });
  return listShared(matter, second).flatMap(({ corners, cells }) => {
    const strain: number = Math.max(
      ...cells.map((cell) => strains.get(parents[cell])?.strain ?? 0),
    );
    const opens: boolean = lines.some(
      ({ breaks }, line) =>
        strain > breaks && corners.every((corner) => members[line][corner] === 1),
    );
    return opens ? [cutAlong(corners, second)] : [];
  });
}
