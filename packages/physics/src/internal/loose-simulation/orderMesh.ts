import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMeshOrder } from "./ILooseMeshOrder";
import type { ILooseThread } from "./ILooseThread";
import { prepareSheetDirections } from "./prepareSheetDirections";

/**
 * Order the cells of a sheet or a volume from what holds it outward.
 *
 * A pull goes from what holds a part to its far end. So a pass in this order brings the pull of the
 * last step on, and one in the opposite order takes the load back. A piece that nothing holds is followed from
 * its first point.
 *
 * @param held Numbers in the part of its points that something holds.
 * @param threads Its threads.
 */
export function orderMesh(
  { count, mesh: { cells, parents } }: Pick<ILooseMatter, "count" | "mesh">,
  held: ReadonlySet<number>,
  threads: readonly ILooseThread[],
): ILooseMeshOrder {
  const width: number = cells.length / parents.length;
  const around: number[][] = Array.from({ length: count }, () => []);
  for (const [at, point] of cells.entries())
    around[point].push(Math.floor(at / width));
  const ranks: Int32Array = new Int32Array(count).fill(-1);
  const queue: number[] = [];
  function reach(point: number): void {
    ranks[point] = queue.length;
    queue.push(point);
  }
  for (const point of [...held].sort((a, b) => a - b)) reach(point);
  const order: number[] = [];
  const branches: { readonly cell: number; readonly point: number; readonly parent: number }[] = [];
  const done: Uint8Array = new Uint8Array(parents.length);
  let at: number = 0;
  function follow(): void {
    for (; at < queue.length; ++at) {
      const parent: number = queue[at];
      for (const cell of around[parent]) {
        if (done[cell] > 0) continue;
        done[cell] = 1;
        order.push(cell);
        for (const point of cells.subarray(width * cell, width * (cell + 1))) {
          if (ranks[point] >= 0) continue;
          reach(point);
          branches.push({ cell, point, parent });
        }
      }
    }
  }
  follow();
  for (let point: number = 0; point < count; ++point) {
    if (ranks[point] >= 0) continue;
    reach(point);
    follow();
  }
  const firsts: readonly number[] = threads.map(({ points }) =>
    points.reduce((least, point) => Math.min(least, ranks[point]), count),
  );
  return {
    cells: order,
    branches,
    ...(width === 3 && { directions: prepareSheetDirections() }),
    threads: [...threads.keys()].sort((a, b) => firsts[a] - firsts[b] || a - b),
  };
}
