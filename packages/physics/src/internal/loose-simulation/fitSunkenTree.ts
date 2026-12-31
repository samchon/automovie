import type { IBoxTree } from "./IBoxTree";
import type { ILooseMeshes } from "./ILooseMeshes";
import type { ISunkenCache } from "./ISunkenCache";
import { buildBoxTree } from "./buildBoxTree";
import { refitBoxTree } from "./refitBoxTree";
import { repairBoxTree } from "./repairBoxTree";

/**
 * Fit the tree over the cells of a volume to where their corners are. It is built where none is kept for these cells.
 *
 * @param cache Where it is kept. Absent, it serves this call alone.
 */
export function fitSunkenTree(
  { matter, volume: { first, mesh: { cells } } }: Pick<ILooseMeshes.IVolume, "matter" | "volume">,
  places: Float64Array,
  cache?: ISunkenCache,
): { readonly around: Float64Array; readonly tree: IBoxTree } {
  const count: number = cells.length / 4;
  const kept = cache?.trees.get(matter);
  const known = kept?.cells === cells ? kept : undefined;
  const around: Float64Array = known?.around ?? new Float64Array(6 * count);
  for (let cell: number = 0; cell < count; ++cell) {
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
  if (known?.tree) {
    refitBoxTree(known.tree, around);
    repairBoxTree(known.tree, around);
    return { around, tree: known.tree };
  }
  const tree: IBoxTree = buildBoxTree(around);
  cache?.trees.set(matter, { cells, around, tree });
  return { around, tree };
}
