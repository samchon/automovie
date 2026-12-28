import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILoosePierced } from "./ILoosePierced";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
import { refitBoxTree } from "./refitBoxTree";
import { sizeCell } from "./sizeCell";

/** Span-scoped reusable volume tetrahedron boxes and refittable trees for {@link listSunken}. */
export interface ISunkenCache {
  readonly trees: Map<number, {
    cells: Uint32Array;
    around: Float64Array;
    tree: IBoxTree | null;
  }>;
  spots: Float64Array;
}

/**
 * List which points of one part lie inside the volume of another. A point on a side between two cells counts once.
 *
 * When a span-scoped `cache` is provided, each volume's tetrahedron `IBoxTree` is built once per span and refitted on
 * subsequent calls.
 *
 * @param crosses The two parts that are asked for.
 */
export function listSunken(
  { meshes, matters }: Pick<ILooseCase, "meshes" | "matters">,
  crosses: ReadonlyMap<number, ILooseCross>,
  places: Float64Array,
  cache?: ISunkenCache,
): readonly ISunken[] {
  const found: ISunken[] = [];
  for (const { matter, volume: { first, mesh: { cells } } } of meshes!.volumes) {
    const own: ILooseCross[] = [];
    for (const cross of crosses.values()) {
      if (cross.first !== cross.second && (cross.first === matter || cross.second === matter))
        own.push(cross);
    }
    if (own.length === 0) continue;
    const tetCount: number = cells.length / 4;
    if (tetCount === 0) continue;

    let entry = cache?.trees.get(matter);
    if (entry === undefined || entry.cells !== cells) {
      entry = {
        cells,
        around: new Float64Array(6 * tetCount),
        tree: null,
      };
      cache?.trees.set(matter, entry);
    }
    const { around } = entry;
    for (let cell: number = 0; cell < tetCount; ++cell) {
      const a3: number = 3 * (first + cells[4 * cell]!);
      const b3: number = 3 * (first + cells[4 * cell + 1]!);
      const c3: number = 3 * (first + cells[4 * cell + 2]!);
      const d3: number = 3 * (first + cells[4 * cell + 3]!);
      const box: number = 6 * cell;
      around[box] = Math.min(places[a3]!, places[b3]!, places[c3]!, places[d3]!);
      around[box + 1] = Math.min(places[a3 + 1]!, places[b3 + 1]!, places[c3 + 1]!, places[d3 + 1]!);
      around[box + 2] = Math.min(places[a3 + 2]!, places[b3 + 2]!, places[c3 + 2]!, places[d3 + 2]!);
      around[box + 3] = Math.max(places[a3]!, places[b3]!, places[c3]!, places[d3]!);
      around[box + 4] = Math.max(places[a3 + 1]!, places[b3 + 1]!, places[c3 + 1]!, places[d3 + 1]!);
      around[box + 5] = Math.max(places[a3 + 2]!, places[b3 + 2]!, places[c3 + 2]!, places[d3 + 2]!);
    }
    if (entry.tree === null) entry.tree = buildBoxTree(around);
    else refitBoxTree(entry.tree, around);
    const tree: IBoxTree = entry.tree;

    for (const cross of own) {
      const { first: from, count } = matters[
        cross.first === matter ? cross.second : cross.first
      ]!;
      const needed: number = 6 * count;
      let spots: Float64Array;
      if (cache !== undefined) {
        if (cache.spots.length < needed) cache.spots = new Float64Array(needed);
        spots = cache.spots;
      } else {
        spots = new Float64Array(needed);
      }
      for (let at: number = 0; at < count; ++at) {
        const p3: number = 3 * (from + at);
        const x: number = places[p3]!;
        const y: number = places[p3 + 1]!;
        const z: number = places[p3 + 2]!;
        const box: number = 6 * at;
        spots[box] = x;
        spots[box + 1] = y;
        spots[box + 2] = z;
        spots[box + 3] = x;
        spots[box + 4] = y;
        spots[box + 5] = z;
      }
      for (let at: number = 0; at < count; ++at) {
        const point: number = from + at;
        for (const cell of findBoxes(tree, around, spots, at)) {
          const a: number = first + cells[4 * cell]!;
          const b: number = first + cells[4 * cell + 1]!;
          const c: number = first + cells[4 * cell + 2]!;
          const d: number = first + cells[4 * cell + 3]!;
          const whole: number = sizeCell(places, a, b, c, d);
          if (whole === 0) continue;
          const s0: number = sizeCell(places, point, b, c, d) / whole;
          if (s0 < 0) continue;
          const s1: number = sizeCell(places, a, point, c, d) / whole;
          if (s1 < 0) continue;
          const s2: number = sizeCell(places, a, b, point, d) / whole;
          if (s2 < 0) continue;
          const s3: number = sizeCell(places, a, b, c, point) / whole;
          if (s3 < 0) continue;
          found.push({
            cross,
            points: [point, a, b, c, d],
            shares: [1, -s0, -s1, -s2, -s3],
          });
          break;
        }
      }
    }
  }
  return found;
}

/** A point of one part inside a tetrahedron of another: the point, then the four corners. */
type ISunken = Pick<ILoosePierced, "cross" | "points" | "shares">;
