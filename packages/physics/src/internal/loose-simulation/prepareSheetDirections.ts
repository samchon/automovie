import type { ILooseMeshOrder } from "./ILooseMeshOrder";
import type { ILooseSheet } from "./ILooseSheet";

/**
 * The paths to the held points stay the same when the projection order
 * reverses. Their flat directions change only with the rest chart or the
 * paths themselves. Both orders share this reader for as long as the paths stay.
 *
 * Inverting the two gradients recovers the edges of the reference triangle.
 * Keep the two components and the divisor separately. Combining them would
 * round the directional strain in a different order.
 *
 * @reference Baraff and Witkin, Large Steps in Cloth Simulation (1998),
 *   section 4.2, material coordinates of the reference triangle.
 */
export function prepareSheetDirections(): (
  sheet: ILooseSheet,
  branches: ILooseMeshOrder["branches"],
) => IDirections {
  let last: {
    readonly sheet: ILooseSheet;
    readonly branches: ILooseMeshOrder["branches"];
    readonly value: IDirections;
  } | undefined;
  return (sheet, branches) => {
    if (last?.sheet === sheet && last.branches === branches) return last.value;
    const { areas, slopes, mesh: { cells } } = sheet;
    const widths = new Float64Array(areas.length);
    for (let cell: number = 0; cell < areas.length; ++cell)
      widths[cell] = Math.sqrt(2 * areas[cell]!);
    const spans = new Float64Array(3 * branches.length);
    for (let i: number = 0; i < branches.length; ++i) {
      const { cell, parent, point } = branches[i]!;
      if (widths[cell] === 0) continue;
      const s6: number = 6 * cell;
      const a: number = slopes[s6 + 2]!;
      const c: number = slopes[s6 + 3]!;
      const b: number = slopes[s6 + 4]!;
      const d: number = slopes[s6 + 5]!;
      const invFlat: number = 1 / (a * d - b * c);
      const c0: number = cells[3 * cell]!;
      const c1: number = cells[3 * cell + 1]!;
      const fromU: number = parent === c0
        ? 0
        : parent === c1
          ? d * invFlat
          : -c * invFlat;
      const fromV: number = parent === c0
        ? 0
        : parent === c1
          ? -b * invFlat
          : a * invFlat;
      const toU: number = point === c0
        ? 0
        : point === c1
          ? d * invFlat
          : -c * invFlat;
      const toV: number = point === c0
        ? 0
        : point === c1
          ? -b * invFlat
          : a * invFlat;
      const u: number = toU - fromU;
      const v: number = toV - fromV;
      spans[3 * i] = u;
      spans[3 * i + 1] = v;
      spans[3 * i + 2] = Math.sqrt(u * u + v * v);
    }
    const value: IDirections = { widths, spans };
    last = { sheet, branches, value };
    return value;
  };
}

interface IDirections {
  /** Length in metres for converting a cell strain to a residual. */
  readonly widths: Float64Array;

  /** Two components in the flat chart and their length, in metres per branch. */
  readonly spans: Float64Array;
}
