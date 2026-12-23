/**
 * The four sides of a tensor-product chart or patch over the unit square.
 *
 * Sides are numbered counterclockwise from `v = 0`: 0 is `v = 0`, 1 is `u = 1`,
 * 2 is `v = 1` and 3 is `u = 0`. This is the numbering of
 * `IAutoMovieBicubicAtlasGeometry`. Every other fact about a side follows from
 * that order, so callers ask here instead of keeping their own tables.
 *
 * Phases along a side grow with `u` or `v`, not along the walk.
 */
export namespace RecoveryTensorSide {
  /** Number of a side. */
  export type Index = 0 | 1 | 2 | 3;

  /** Every side in counterclockwise order. */
  export const ALL: readonly [0, 1, 2, 3] = [0, 1, 2, 3];

  /** Parameter that varies along a side: 0 for `u`, 1 for `v`. */
  export function axis(side: Index): 0 | 1 {
    return side % 2 === 0 ? 0 : 1;
  }

  /** Value of the parameter that stays constant on a side. */
  export function line(side: Index): 0 | 1 {
    return side === 1 || side === 2 ? 1 : 0;
  }

  /** Side whose varying parameter is `axis` at the constant value `line`. */
  export function at(axis: 0 | 1, line: 0 | 1): Index {
    if (axis === 0) return line === 0 ? 0 : 2;
    return line === 0 ? 3 : 1;
  }

  /** Whether the counterclockwise walk grows (1) or falls (-1) with the phase. */
  export function walk(side: Index): 1 | -1 {
    return side < 2 ? 1 : -1;
  }

  /** Place of a side's constant value in `[u start, u end, v start, v end]`. */
  export function bound(side: Index): Index {
    return (2 * (1 - axis(side)) + line(side)) as Index;
  }

  /** The `[u, v]` place on the line `constant` where `axis` has the value `phase`. */
  export function place(
    axis: 0 | 1,
    phase: number,
    constant: number,
  ): [number, number] {
    return axis === 0 ? [phase, constant] : [constant, phase];
  }

  /** The `[u, v]` place of a phase on a side. */
  export function point(side: Index, phase: number): [number, number] {
    return place(axis(side), phase, line(side));
  }

  /** Index of the `k`th control of a side in a row-major `columns` by `rows` net. */
  export function control(
    side: Index,
    columns: number,
    rows: number,
    k: number,
  ): number {
    const [column, row]: [number, number] =
      axis(side) === 0
        ? [k, line(side) * (rows - 1)]
        : [line(side) * (columns - 1), k];
    return row * columns + column;
  }

  /** Indices of a row-major net that lie on none of its sides. */
  export function interior(columns: number, rows: number): number[] {
    const indices: number[] = [];
    for (let row: number = 1; row < rows - 1; row++)
      for (let column: number = 1; column < columns - 1; column++)
        indices.push(row * columns + column);
    return indices;
  }

  /**
   * A side and its phase interval after replacing `u` by `1 - u`, which turns
   * the orientation of the chart over.
   */
  export function mirror(props: IInterval): IInterval {
    return axis(props.side) === 0
      ? { side: props.side, start: props.end, end: props.start }
      : { ...props, side: at(1, line(props.side) === 0 ? 1 : 0) };
  }

  /** A directed phase interval on a side. */
  export interface IInterval {
    side: Index;
    start: number;
    end: number;
  }
}
