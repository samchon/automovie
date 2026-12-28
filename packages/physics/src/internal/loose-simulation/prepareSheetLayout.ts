import type { ILooseFabric } from "./ILooseFabric";
import type { ILooseSheet } from "./ILooseSheet";
import { orderSheet } from "./orderSheet";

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
  const bent = bends.map(({ bend: hardness, shares }) => {
    const own: readonly number[] = [
      ...new Set(shares.flatMap(({ fold }) => [...ends.subarray(4 * fold, 4 * fold + 4)])),
    ];
    return {
      hardness,
      own,
      slots: new Int32Array(own.length * own.length),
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
    for (let i: number = 0; i < own.length; ++i)
      for (
      let j: number = 0;
      j < own.length;
      ++j
    )
      beside[own[i]! / 3]!.add(own[j]!);
  };
  for (let cell: number = 0; cell < total; ++cell)
    join(corners.subarray(3 * cell, 3 * cell + 3));
  for (const { own } of bent) join(own);
  for (const [a, b] of pairs) join([3 * a, 3 * b]);
  /** Where the slots of each place begin, and the other place of each slot. */
  const rows: Int32Array = new Int32Array(count + 1);
  for (let node: number = 0; node < count; ++node)
    rows[node +
    1] = rows[node]! + beside[node]!.size;
  const columns: Int32Array = Int32Array.from(
    beside.flatMap((own) => [...own].sort((a, b) => a - b)),
  );
  const slotOf = (a: number, b: number): number => columns.indexOf(
    b,
    rows[a / 3]!,
  );
  /** The slot of each place with itself. */
  const middles: Int32Array = Int32Array.from({ length: count }, (_, node) =>
    slotOf(3 * node, 3 * node),
  );
  const slots: Int32Array = Int32Array.from({ length: 9 * total }, (_, k) => {
    const cell: number = (k / 9) | 0;
    return slotOf(
      corners[3 * cell + (((k % 9) / 3) | 0)]!,
      corners[3 * cell + (k % 3)]!,
    );
  });
  for (const { own, slots: to } of bent)
    for (let k: number = 0; k < to.length; ++k)
      to[k] = slotOf(own[(k / own.length) | 0]!, own[k % own.length]!);
  return {
    count, total, corners, ends, stiff, tight, bends, bent, slopes, folds,
    rows, columns, middles, slots, order: orderSheet(rows, columns),
  };
}

/** How much stiffer than the hardest thread a distance between places is. The push that it gets takes up the rest. */
const TIGHT: number = 10;
