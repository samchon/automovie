import type { ILooseCase } from "./ILooseCase";
import type { ILooseSwept } from "./ILooseSwept";
import { spanOfWear } from "./spanOfWear";

/**
 * Write what small steps keep of one part: the strain that stays in its cells, half of the matter around each of its
 * points, then what sticks by its points, the edges that stand in its cells and its lips, each list behind its count.
 *
 * Every entry begins with its place in the list of all parts, because the small steps go through that list in
 * order and who goes on has to do so too. What was just caught bears any force, for which -1 stands. `unpackSwept` reads it.
 */
export function packSwept(
  one: Pick<ILooseCase, "matters" | "meshes" | "owners">,
  { wear, radii, glues, entries, lips }: ILooseSwept,
  matter: number,
): readonly number[] {
  const { owners, matters } = one;
  const { first, count } = matters[matter];
  const [from, size]: readonly [number, number] = spanOfWear(one, matter);
  const stuck: readonly (readonly number[])[] = glues.flatMap((
    { statement, point, solid, points, weights, anchor, bears },
    place,
  ) =>
    (owners[point] === matter ? [[place, statement, point, solid, ...anchor, bears === Infinity ? -1 : bears, points.length, ...points, ...weights]] : []));
  const edges: readonly (readonly number[])[] = entries.flatMap(
    ({ statement, matter: own, cell, place: at }, place) => (own === matter
      ? [[place, statement, cell, ...at]]
      : []),
  );
  const parted: readonly (readonly number[])[] = lips.flatMap(
    ([a, b], place) => (owners[a] === matter ? [[place, a, b]] : []),
  );
  return [
    ...wear.subarray(from, from + size),
    ...radii.subarray(first, first + count),
    stuck.length,
    ...stuck.flat(),
    edges.length,
    ...edges.flat(),
    parted.length,
    ...parted.flat(),
  ];
}
