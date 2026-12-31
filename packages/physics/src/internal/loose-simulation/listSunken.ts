import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILoosePierced } from "./ILoosePierced";
import type { ISunkenCache } from "./ISunkenCache";
import { findBoxes } from "./findBoxes";
import { fitSunkenTree } from "./fitSunkenTree";
import { sizeCell } from "./sizeCell";

/**
 * List which points of one part lie inside the volume of another. A point on a side between two cells counts once.
 *
 * With a `cache` the tree over the cells of each volume is built once and only fitted by later calls.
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
  for (const { matter, volume } of meshes!.volumes) {
    const { first, mesh: { cells } } = volume;
    const own: ILooseCross[] = [];
    for (const cross of crosses.values()) {
      if (cross.first !== cross.second && (cross.first === matter || cross.second === matter))
        own.push(cross);
    }
    if (own.length === 0) continue;
    if (cells.length === 0) continue;

    const { around, tree } = fitSunkenTree({ matter, volume }, places, cache);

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
