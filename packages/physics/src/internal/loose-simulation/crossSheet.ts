import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseCut } from "./ILooseCut";
import type { ILooseMesh } from "./ILooseMesh";
import { squared } from "./squared";
import { weighCell } from "./weighCell";

/** Share of a stretch or of a corner that is rounding and no way. */
const NONE: number = 1 / 1_073_741_824;

/**
 * Lay a known line onto a sheet at rest, triangle by triangle.
 *
 * The line is taken square down onto each triangle, and where several lie under it, such as the
 * layers of a fold, onto the nearest one. One that is farther from the line than its own longest side
 * is not under it. Where the line goes from one triangle to the next over their common
 * side it leaves and enters at one place, also when both lie at an angle.
 *
 * Each triangle parts at the second at which the line leaves it.
 */
export function crossSheet(
  { cells, parents }: ILooseMesh,
  rest: Float64Array,
  { path, seconds, statement }: AutoMoviePhysicsLooseSimulation.ICut,
): readonly ILooseCut[] {
  function cornersOf(cell: number): readonly number[] {
    return [cells[3 * cell], cells[3 * cell + 1], cells[3 * cell + 2]];
  }
  function placeOf(point: number): readonly number[] {
    return [rest[3 * point], rest[3 * point + 1], rest[3 * point + 2]];
  }
  function mix(
    from: readonly number[],
    to: readonly number[],
    share: number,
  ): readonly number[] {
    return from.map((value, k) => value + share * (to[k] - value));
  }
  function distance(from: readonly number[], to: readonly number[]): number {
    return Math.sqrt(
      from.reduce((sum, value, axis) => sum + squared(value - to[axis]), 0),
    );
  }
  function lay(
    corners: readonly number[],
    weights: readonly number[],
  ): readonly number[] {
    return [0, 1, 2].map((axis) =>
      corners.reduce(
        (sum, corner, k) => sum + weights[k] * rest[3 * corner + axis],
        0,
      ),
    );
  }

  const cuts: ILooseCut[] = [];
  let last: { readonly cell: number; readonly corners: ReadonlySet<number>; readonly place: readonly number[] } | null = null;
  for (let stretch: number = 0; stretch + 1 < seconds.length; ++stretch) {
    const [begin, end]: readonly (readonly number[])[] = [
      [...path.subarray(3 * stretch, 3 * stretch + 3)],
      [...path.subarray(3 * stretch + 3, 3 * stretch + 6)],
    ];
    function weigh(cell: number, share: number): readonly number[] {
      return weighCell(rest, cornersOf(cell), mix(begin, end, share));
    }
    const over: IOver[] = [];
    for (let cell: number = 0; cell < parents.length; ++cell) {
      const [first, second]: readonly (readonly number[])[] = [
        weigh(cell, 0),
        weigh(cell, 1),
      ];
      let [from, to]: [number, number] = [0, 1];
      for (const [k, value] of first.entries()) {
        const rate: number = second[k] - value;
        if (rate > 0) from = Math.max(from, -value / rate);
        else if (rate < 0) to = Math.min(to, -value / rate);
        else if (!(value >= 0)) to = -Infinity;
      }
      if (!(to - from > NONE)) continue;
      const corners: readonly number[] = cornersOf(cell);
      const [middle, places]: readonly [number, readonly (readonly number[])[]] = [
        (from + to) / 2,
        corners.map(placeOf),
      ];
      const apart: number = distance(
        mix(begin, end, middle),
        lay(corners, weigh(cell, middle)),
      );
      if (
        apart <=
        Math.max(...places.map((place, k) => distance(place, places[(k + 1) % 3])))
      )
        over.push({ cell, from, to, apart });
    }
    const shares: readonly number[] = [...new Set(over.flatMap(({ from, to }) => [from, to]))].sort(
      (a, b) => a - b,
    );
    const runs: IOver[] = [];
    for (const [at, from] of shares.slice(0, -1).entries()) {
      const to: number = shares[at + 1];
      if (to - from <= NONE) continue;
      const own: readonly IOver[] = over.filter(
        (one) => one.from <= from + NONE && one.to >= to - NONE,
      );
      if (own.length === 0) continue;
      const best: IOver = own.reduce((least, one) => (one.apart < least.apart
        ? one
        : least));
      const before: IOver | undefined = runs[runs.length - 1];
      if (before?.cell === best.cell && from - before.to <= NONE)
        before.to = to;
      else runs.push({ ...best, from, to });
    }
    for (const { cell, from, to } of runs) {
      const corners: readonly number[] = cornersOf(cell);
      const [enters, leaves]: readonly (readonly number[])[] = [
        weigh(cell, from),
        weigh(cell, to),
      ];
      // What was left on a common side or at a common corner is where this one is entered.
      const goes: boolean = last !== null &&
        (last.cell === cell ||
        [...last.corners].every((
        corner,
      ) => corners.includes(corner))) &&
        (from > NONE ||
        stretch > 0);
      const place: readonly number[] = lay(corners, leaves);
      cuts.push({
        from: { cell, place: goes ? last!.place : lay(corners, enters) },
        to: { cell, place },
        statement,
        second: seconds[stretch] + to * (seconds[stretch + 1] - seconds[stretch]),
      });
      last =
        { cell, corners: new Set(corners.filter((_, k) => leaves[k] > NONE)), place };
    }
  }
  return cuts;
}

/** A stretch of the line over one triangle, from one share of the stretch to another. */
interface IOver {
  readonly cell: number;
  from: number;
  to: number;

  /** Metres between the line and the triangle in the middle. */
  readonly apart: number;
}
