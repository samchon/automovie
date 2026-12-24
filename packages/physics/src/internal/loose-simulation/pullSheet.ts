import type { ILooseFabric } from "./ILooseFabric";
import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseStrain } from "./ILooseStrain";
import type { ILooseSweep } from "./ILooseSweep";
import { moveRows } from "./moveRows";
import { pullThread } from "./pullThread";
import { readDrift } from "./readDrift";
import { readThreadMatter } from "./readThreadMatter";
import { strainFacet } from "./strainFacet";

/**
 * Bring a sheet to its stretch and its shear: first the shear of each triangle, then all threads that run
 * along the first direction, then those across it.
 *
 * Where a triangle has no edge along a thread it is stretched by itself. Matter that is alike in all
 * directions draws in across a stretch, so the three strains of each of its triangles are solved together.
 *
 * @param shape The sheet at its present rest shape.
 * @param wear Three numbers of each triangle that stay of its strain.
 * @param cells The triangles in the order in which they are solved.
 * @param threads The threads in theirs.
 */
export function pullSheet(
  sweep: ILooseSweep,
  own: Pick<ILooseMeshes.ISheet, "fabrics">,
  shape: ILooseSheet,
  wear: Float64Array,
  cells: readonly number[],
  threads: readonly number[],
): ILooseStrain {
  const { first, areas, slopes, mesh: { cells: corners } } = shape;
  const out: ILooseStrain = {
    cells: new Float64Array(3 * areas.length),
    threads: shape.threads.map(
      ({ lengths }) => new Float64Array(lengths.length),
    ),
  };
  function solve(
    cell: number,
    rows: readonly number[],
    gives: Float64Array,
  ): void {
    const points: readonly number[] = [
      first + corners[3 * cell],
      first + corners[3 * cell + 1],
      first + corners[3 * cell + 2],
    ];
    /** Share by which its stress runs ahead of its strain. */
    const lag: number = own.fabrics[cell].retardation / sweep.length;
    const { values, moves } = strainFacet(
      sweep.places,
      slopes,
      wear,
      cell,
      points,
    );
    const ways: Float64Array = rows.length === 3
      ? moves
      : moves.slice(9 * rows[0], 9 * rows[0] + 9);
    const misses: Float64Array = Float64Array.from(
      rows,
      (row, k) => values[row] + (lag > 0 ? lag * readDrift(sweep, points, ways, k) : 0),
    );
    const forces: Float64Array = moveRows(
      sweep,
      points,
      ways,
      misses,
      gives,
      lag,
    );
    for (const [k, row] of rows.entries())
      out.cells[3 * cell +
      row] =
      forces[k];
  }
  for (const cell of cells) {
    if (areas[cell] === 0) continue;
    const fabric: ILooseFabric = own.fabrics[cell];
    if (fabric.contraction !== null)
      solve(cell, [0, 1, 2], readGives(fabric, areas[cell]));
    else if (fabric.shear !== 0)
      solve(cell, [2], Float64Array.of(fabric.shear === null ? 0 : 1 / (fabric.shear * areas[cell])));
  }
  for (const across of [false, true]) {
    const alone: ReadonlySet<number> = new Set(shape.single[Number(across)]);
    if (alone.size > 0)
      for (const cell of cells) {
        const { contraction, stretch, across: other }: ILooseFabric = own.fabrics[cell];
        const stiff: number | null = across ? other : stretch;
        if (alone.has(cell) && contraction === null)
          solve(cell, [Number(across)], Float64Array.of(stiff === null ? 0 : 1 / (stiff * areas[cell])));
      }
    for (const number of threads) {
      const thread = shape.threads[number];
      if (
        thread.across !== across ||
        thread.facets.every((beside) => beside.every((
        cell,
      ) => own.fabrics[cell].contraction !== null))
      )
        continue;
      out.threads[number].set(
        pullThread(
          sweep,
          thread,
          first,
          readThreadMatter(own, shape, thread, wear),
        ),
      );
    }
  }
  return out;
}

/** How the three strains of even matter give way for the forces of a triangle. */
function readGives(
  { stretch, shear, contraction }: ILooseFabric,
  area: number,
): Float64Array {
  if (stretch === null) return new Float64Array(9);
  const own: number = 1 / (stretch * area);
  return Float64Array.of(
    own,
    -contraction! * own,
    0,
    -contraction! * own,
    own,
    0,
    0,
    0,
    1 / (shear! * area),
  );
}
