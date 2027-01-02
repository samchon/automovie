import type { ILooseFabric } from "./ILooseFabric";
import type { ILooseSheet } from "./ILooseSheet";
import { chooseSheetOrder } from "./chooseSheetOrder";

/**
 * Prepare the stiffness and sparse matrix layout shared by all poses of a sheet.
 *
 * @param nodes Place of each point after welding.
 * @param count Number of places.
 * @param pairs Places between which a distance is always stated.
 */
export function prepareSheetLayout(
  { areas, slopes, mesh: { cells }, folds, curvatures }: Pick<ILooseSheet, "areas" | "slopes" | "folds" | "curvatures"> & {
    readonly mesh: Pick<ILooseSheet["mesh"], "cells">;
  },
  fabrics: readonly ILooseFabric[],
  nodes: ArrayLike<number>,
  count: number,
  pairs: readonly (readonly [number, number])[] = [],
) {
  const total: number = areas.length;
  const corners: Int32Array = Int32Array.from(
    cells,
    (point) => 3 * nodes[point]!,
  );
  const ends: Int32Array = Int32Array.from(
    folds.flatMap(({ points }) => points.map((point) => 3 * nodes[point]!)),
  );
  /** Newtons per metre of both threads and of the shear, by the area of each triangle. */
  const stiff: Float64Array = new Float64Array(3 * total);
  let hardest: number = 0;
  for (let cell: number = 0; cell < total; ++cell) {
    const { stretch, across, shear } = fabrics[cell]!;
    stiff.set(
      [areas[cell]! * stretch!, areas[cell]! * across!, areas[cell]! * shear!],
      3 * cell,
    );
    hardest = Math.max(hardest, stretch!, across!);
  }
  const tight: number = TIGHT * hardest;
  /** Of each share of a fold in the bend of a triangle its fold and three numbers. */
  const bends: readonly { readonly bend: number; readonly shares: readonly ILooseSheet.ICurvature[] }[] =
    curvatures.flatMap((shares, cell) => {
      const bend: number = areas[cell]! * fabrics[cell]!.bend;
      return bend > 0 && shares.length > 0 ? [{ bend, shares }] : [];
    });

  // Which places a triangle, a bend or a pair ties to each other never changes, so the stiffness between them has fixed slots.
  // Store only upper-triangular slots (`node <= other`) since every stiffness block satisfies `A_ji = A_ij^T`.
  const bent = bends.map(({ bend: hardness, shares }) => {
    const own: readonly number[] = [
      ...new Set(shares.flatMap(({ fold }) => [...ends.subarray(4 * fold, 4 * fold + 4)])),
    ].sort((a, b) => a - b);
    const size: number = own.length;
    return {
      hardness,
      own,
      slots: new Int32Array((size * (size + 1)) / 2),
      shares: shares.map((one) => ({
        ...one,
        at: [0, 1, 2, 3].map((corner) =>
          own.indexOf(ends[4 * one.fold + corner]!),
        ),
      })),
    };
  });
  const beside: readonly Set<number>[] = Array.from(
    { length: count },
    (_, node) => new Set([3 * node]),
  );
  const join = (own: ArrayLike<number>): void => {
    for (let i: number = 0; i < own.length; ++i) {
      const a: number = own[i]!;
      for (let j: number = i; j < own.length; ++j) {
        const b: number = own[j]!;
        if (a <= b) beside[a / 3]!.add(b);
        else beside[b / 3]!.add(a);
      }
    }
  };
  for (let cell: number = 0; cell < total; ++cell)
    join(corners.subarray(3 * cell, 3 * cell + 3));
  for (const { own } of bent) join(own);
  for (const [a, b] of pairs) join([3 * a, 3 * b]);
  /** Where the slots of each place begin, and the other place of each slot (upper triangle: `other >= 3 * node`). */
  const rows: Int32Array = new Int32Array(count + 1);
  for (let node: number = 0; node < count; ++node)
    rows[node + 1] = rows[node]! + beside[node]!.size;
  const columns: Int32Array = Int32Array.from(
    beside.flatMap((own) => [...own].sort((a, b) => a - b)),
  );
  const slotOf = (a: number, b: number): number => {
    const low: number = a <= b ? a : b;
    const high: number = a <= b ? b : a;
    return columns.indexOf(high, rows[low / 3]!);
  };
  /** The slot of each place with itself. */
  const middles: Int32Array = Int32Array.from({ length: count }, (_, node) =>
    slotOf(3 * node, 3 * node),
  );
  /** Six upper-triangular slots per triangle: diagonals (0,0),(1,1),(2,2) then off-diagonals (0,1),(0,2),(1,2). */
  const slots: Int32Array = new Int32Array(6 * total);
  for (let cell: number = 0; cell < total; ++cell) {
    const c0: number = corners[3 * cell]!;
    const c1: number = corners[3 * cell + 1]!;
    const c2: number = corners[3 * cell + 2]!;
    const base: number = 6 * cell;
    slots[base] = slotOf(c0, c0);
    slots[base + 1] = slotOf(c1, c1);
    slots[base + 2] = slotOf(c2, c2);
    slots[base + 3] = slotOf(c0, c1);
    slots[base + 4] = slotOf(c0, c2);
    slots[base + 5] = slotOf(c1, c2);
  }
  for (const { own, slots: to } of bent) {
    const size: number = own.length;
    let at: number = 0;
    for (let i: number = 0; i < size; ++i)
      for (let j: number = i; j < size; ++j)
        to[at++] = slotOf(own[i]!, own[j]!);
  }
  return {
    count, total, corners, ends, stiff, tight, bends, bent, slopes, folds,
    rows, columns, middles, slots, order: chooseSheetOrder(rows, columns),
  };
}

/** How much stiffer than the hardest thread a distance between places is. The push that it gets takes up the rest. */
const TIGHT: number = 10;
