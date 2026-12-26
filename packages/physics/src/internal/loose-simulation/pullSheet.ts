import type { ILooseFabric } from "./ILooseFabric";
import type { ILooseMeshOrder } from "./ILooseMeshOrder";
import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseStrain } from "./ILooseStrain";
import type { ILooseStrained } from "./ILooseStrained";
import type { ILooseSweep } from "./ILooseSweep";
import type { ILooseThreadMatter } from "./ILooseThreadMatter";
import type { ISheetScratch } from "./ISheetScratch";
import type { IThreadScratch } from "./IThreadScratch";
import { createStrained } from "./createStrained";
import { meshSweepCost } from "./meshSweepCost";
import { missMeshes } from "./missMeshes";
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
 * @param wear The permanent strains of all sheets and volumes.
 * @param orders The order in which the triangles and threads are solved.
 * @param distance Accepted error in metres along a branch from a hold.
 * @param budget Operations left for the simulation.
 * @reference Macklin, Müller and Chentanez, XPBD, 2016, Eq. 18. Retain the force
 *   of each compliant constraint across corrections within the same step.
 */
export function pullSheet(
  sweep: ILooseSweep,
  own: ILooseMeshes.ISheet,
  shape: ILooseSheet,
  wear: Float64Array,
  orders: readonly ILooseMeshOrder[],
  distance: number,
  budget: { left: number },
  settles: boolean = false,
  prior?: ILooseStrain,
  threadMatters?: readonly (ILooseThreadMatter | null)[],
  threadScratch?: IThreadScratch,
  sheetScratch?: ISheetScratch,
  singleMask?: Uint8Array,
): ILooseStrain {
  const { first, areas, slopes, mesh: { cells: corners } } = shape;
  const { cells, threads } = orders[own.matter]!;
  const stays: Float64Array = wear.subarray(own.wear, own.wear + 3 * areas.length);
  const out: ILooseStrain = prior ?? {
    cells: new Float64Array(3 * areas.length),
    threads: shape.threads.map(
      ({ lengths }) => new Float64Array(lengths.length),
    ),
  };
  const strained: ILooseStrained = sheetScratch ? sheetScratch.strained : createStrained();
  const points: number[] = sheetScratch ? sheetScratch.points : [0, 0, 0];
  const all: IStrainRows = sheetScratch
    ? sheetScratch.all
    : { rows: [0, 1, 2], ways: strained.moves, misses: new Float64Array(3) };
  const each: readonly IStrainRows[] = sheetScratch
    ? sheetScratch.each
    : [0, 1, 2].map((row) => ({
        rows: [row],
        ways: strained.moves.subarray(9 * row, 9 * row + 9),
        misses: new Float64Array(1),
      }));
  const alike: Float64Array = sheetScratch ? sheetScratch.alike : new Float64Array(1);
  function solve(
    cell: number,
    { rows, ways, misses }: IStrainRows,
    gives: Float64Array,
  ): void {
    for (let corner: number = 0; corner < 3; ++corner)
      points[corner] = first + corners[3 * cell + corner];
    /** Share by which its stress runs ahead of its strain. Zero while finding static rest. */
    const lag: number = settles ? 0 : own.fabrics[cell]!.retardation / sweep.length;
    const { values } = strainFacet(
      sweep.places,
      slopes,
      stays,
      cell,
      points,
      strained,
      rows.length === 1 ? rows[0]! : "all",
    );
    for (let k: number = 0; k < rows.length; ++k) {
      misses[k] = values[rows[k]] + (lag > 0 ? lag * readDrift(sweep, points, ways, k) : 0);
      for (let column: number = 0; column < rows.length; ++column)
        misses[k] -= gives[k * rows.length + column] * out.cells[3 * cell + rows[column]];
    }
    const forces: Float64Array = moveRows(
      sweep,
      points,
      ways,
      misses,
      gives,
      lag,
    );
    for (let k: number = 0; k < rows.length; ++k)
      out.cells[3 * cell + rows[k]] += forces[k];
  }
  /** Solve one strain of a triangle by itself, which gives nothing without a stiffness. */
  function solveOne(cell: number, row: number, stiff: number | null): void {
    alike[0] = stiff === null ? 0 : 1 / (stiff * areas[cell]);
    solve(cell, each[row], alike);
  }
  for (const cell of cells) {
    if (areas[cell] === 0) continue;
    const fabric: ILooseFabric = own.fabrics[cell];
    if (fabric.contraction !== null)
      solve(cell, all, readGives(fabric, areas[cell]));
    else if (fabric.shear !== 0) solveOne(cell, 2, fabric.shear);
  }
  if (own.fabrics.every(({ contraction }) => contraction !== null)) {
    const residual = (): number => missMeshes(
      { sheets: [own], volumes: [] },
      { sheets: [shape], volumes: [] },
      orders, sweep, wear, { strains: [out], sizes: [] }, settles,
    );
    // Adjacent triangles can undo a stiff sheet's first projection. Stop at
    // the requested distance, or once a correction no longer improves it.
    let miss: number = residual();
    for (let pass: number = 1; miss > distance && pass < cells.length && budget.left > 0; ++pass) {
      const at: number = 3 * first;
      const end: number = at + 3 * shape.count;
      const places: Float64Array = sweep.places.slice(at, end);
      const forces: Float64Array = sweep.forces.slice(at, end);
      const pulls: Float64Array = out.cells.slice();
      budget.left -= meshSweepCost(corners.length, 0, shape.count, 0);
      for (const cell of cells)
        if (areas[cell] > 0) solve(cell, all, readGives(own.fabrics[cell], areas[cell]));
      const next: number = residual();
      if (next >= miss) {
        sweep.places.set(places, at);
        sweep.forces.set(forces, at);
        out.cells.set(pulls);
        break;
      }
      miss = next;
    }
    return out;
  }
  for (let passAcross: number = 0; passAcross < 2; ++passAcross) {
    const across: boolean = passAcross === 1;
    const singleList: readonly number[] = shape.single[passAcross]!;
    if (singleList.length > 0) {
      const maskBit: number = passAcross === 0 ? 1 : 2;
      const alone: ReadonlySet<number> | null =
        singleMask === undefined ? new Set(singleList) : null;
      for (let i: number = 0; i < cells.length; ++i) {
        const cell: number = cells[i]!;
        if (
          singleMask !== undefined
            ? (singleMask[cell]! & maskBit) === 0
            : !alone!.has(cell)
        )
          continue;
        const { contraction, stretch, across: other }: ILooseFabric = own.fabrics[cell]!;
        if (contraction !== null) continue;
        solveOne(cell, passAcross, across ? other : stretch);
      }
    }
    for (let t: number = 0; t < threads.length; ++t) {
      const number: number = threads[t]!;
      const thread = shape.threads[number]!;
      if (thread.across !== across) continue;
      const matter: ILooseThreadMatter | null =
        threadMatters !== undefined
          ? threadMatters[number] ?? null
          : thread.facets.every((beside) =>
                beside.every((cell) => own.fabrics[cell]!.contraction !== null),
              )
            ? null
            : readThreadMatter(own, shape, thread, stays);
      if (matter === null) continue;
      pullThread(
        sweep,
        thread,
        first,
        matter,
        out.threads[number]!,
        settles,
        threadScratch,
      );
    }
  }
  return out;
}

/** Some strains of a triangle that are solved together, with the lists for them. */
interface IStrainRows {
  /** Their numbers. */
  readonly rows: readonly number[];

  /** How they grow with its corners. */
  readonly ways: Float64Array;

  /** What they miss, which becomes the forces. */
  readonly misses: Float64Array;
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
