import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";

import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILoosePierced } from "./ILoosePierced";
import { boundPoints } from "./boundPoints";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";

/**
 * List where edges go through triangles of another part, or of the same one where they have no common point. Points that
 * a hold joins are one.
 *
 * @param crosses The two parts that are asked for, by the first times the count of all matters plus the second.
 */
export function listPierced(
  { meshes, matters, owners }: Pick<ILooseCase, "meshes" | "matters" | "owners">,
  crosses: ReadonlyMap<number, ILooseCross>,
  places: Float64Array,
): readonly ILoosePierced[] {
  if (crosses.size === 0) return [];
  const { facets, edges, joins } = meshes!;
  function isOne(a: number, b: number): boolean {
    return a === b || (joins !== null && joins[a] === joins[b]);
  }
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
  const read = (i: number): number[] => [
    places[3 * i]!,
    places[3 * i + 1]!,
    places[3 * i + 2]!,
  ];
  const found: ILoosePierced[] = [];
  for (const [edge, [p, q]] of lines.entries())
    for (const facet of findBoxes(tree, around, along, edge)) {
      const [a, b, c]: readonly number[] = sides[facet];
      if ([a, b, c].some((corner) => isOne(corner, p) || isOne(corner, q)))
        continue;
      const cross: ILooseCross | undefined = crosses.get(
        Math.min(owners[p], owners[a]) * matters.length + Math.max(owners[p], owners[a]),
      );
      if (!cross) continue;
      const hit = AutoMovieGeometryMeshInspectionOperations.readSegmentPiercing(
        read(p),
        read(q),
        [read(a), read(b), read(c)],
      );
      if (!hit) continue;
      const [left, right, x, y, z] = hit.shares;
      found.push({
        cross,
        points: [p, q, a, b, c],
        shares: [left!, right!, -x!, -y!, -z!],
      });
    }
  return found;
}
