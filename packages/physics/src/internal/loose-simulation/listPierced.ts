import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILoosePierced } from "./ILoosePierced";
import { boundPoints } from "./boundPoints";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
import { sizeCell } from "./sizeCell";

/**
 * List where edges go through triangles of another part, or of the same one where they have no common point.
 *
 * @param crosses The two parts that are asked for, by the first times the count of all matters plus the second.
 */
export function listPierced(
  { meshes, matters, owners }: Pick<ILooseCase, "meshes" | "matters" | "owners">,
  crosses: ReadonlyMap<number, ILooseCross>,
  places: Float64Array,
): readonly ILoosePierced[] {
  if (crosses.size === 0) return [];
  const { facets, edges } = meshes!;
  const asked: ReadonlySet<number> = new Set(
    [...crosses.values()].flatMap(({ first, second }) => [first, second]),
  );
  function listOwn(
    all: Uint32Array,
    width: number,
  ): readonly (readonly number[])[] {
    return Array.from({ length: all.length / width }, (_, k) => Array.from(all.subarray(width * k, width * k + width))).filter(
      ([point]) => asked.has(owners[point]),
    );
  }
  const [sides, lines]: readonly (readonly (readonly number[])[])[] = [
    listOwn(facets, 3),
    listOwn(edges, 2),
  ];
  if (sides.length === 0) return [];
  const along: Float64Array = boundPoints(
    [places],
    lines,
    lines.map(() => 0),
  );
  const around: Float64Array = boundPoints(
    [places],
    sides,
    sides.map(() => 0),
  );
  const tree: IBoxTree = buildBoxTree(around);
  const found: ILoosePierced[] = [];
  for (const [edge, [p, q]] of lines.entries())
    for (const facet of findBoxes(tree, around, along, edge)) {
      const [a, b, c]: readonly number[] = sides[facet];
      if ([a, b, c].includes(p) || [a, b, c].includes(q)) continue;
      const cross: ILooseCross | undefined = crosses.get(
        Math.min(owners[p], owners[a]) * matters.length + Math.max(owners[p], owners[a]),
      );
      if (!cross) continue;
      const [near, far]: readonly number[] = [p, q].map((end) =>
        sizeCell(places, a, b, c, end),
      );
      if (!(near * far < 0)) continue;
      const turns: readonly number[] = [
        sizeCell(places, p, q, b, c),
        sizeCell(places, p, q, c, a),
        sizeCell(places, p, q, a, b),
      ];
      if (
        !turns.every((value) => value > 0) &&
        !turns.every((value) => value < 0)
      )
        continue;
      const [share, whole]: readonly [number, number] = [
        near / (near - far),
        turns[0] + turns[1] + turns[2],
      ];
      found.push({
        cross,
        points: [p, q, a, b, c],
        shares: [1 - share, share, ...turns.map((value) => -value / whole)],
      });
    }
  return found;
}
