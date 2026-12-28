import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IBoxTree } from "./IBoxTree";
import type { ILooseCut } from "./ILooseCut";
import type { ILooseMesh } from "./ILooseMesh";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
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

  // Build one AABB tree over triangles expanded by their longest edge so each stretch only tests nearby triangles.
  const cellCount: number = parents.length;
  const longest: Float64Array = new Float64Array(cellCount);
  const triBoxes: Float64Array = new Float64Array(6 * cellCount);
  for (let cell: number = 0; cell < cellCount; ++cell) {
    const p0: number = 3 * cells[3 * cell]!;
    const p1: number = 3 * cells[3 * cell + 1]!;
    const p2: number = 3 * cells[3 * cell + 2]!;
    const x0: number = rest[p0]!, y0: number = rest[p0 + 1]!, z0: number = rest[p0 + 2]!;
    const x1: number = rest[p1]!, y1: number = rest[p1 + 1]!, z1: number = rest[p1 + 2]!;
    const x2: number = rest[p2]!, y2: number = rest[p2 + 1]!, z2: number = rest[p2 + 2]!;
    const e01: number = Math.sqrt(squared(x1 - x0) + squared(y1 - y0) + squared(z1 - z0));
    const e12: number = Math.sqrt(squared(x2 - x1) + squared(y2 - y1) + squared(z2 - z1));
    const e20: number = Math.sqrt(squared(x0 - x2) + squared(y0 - y2) + squared(z0 - z2));
    const maxEdge: number = Math.max(e01, e12, e20);
    longest[cell] = maxEdge;
    const pad: number = maxEdge * (1 + 64 * Number.EPSILON);
    const b: number = 6 * cell;
    triBoxes[b] = Math.min(x0, x1, x2) - pad;
    triBoxes[b + 1] = Math.min(y0, y1, y2) - pad;
    triBoxes[b + 2] = Math.min(z0, z1, z2) - pad;
    triBoxes[b + 3] = Math.max(x0, x1, x2) + pad;
    triBoxes[b + 4] = Math.max(y0, y1, y2) + pad;
    triBoxes[b + 5] = Math.max(z0, z1, z2) + pad;
  }
  const tree: IBoxTree | null = cellCount > 0 ? buildBoxTree(triBoxes) : null;
  const segBox: Float64Array = new Float64Array(6);

  const cuts: ILooseCut[] = [];
  let last: { readonly cell: number; readonly corners: ReadonlySet<number>; readonly place: readonly number[] } | null = null;
  let prevEndWeights: Map<number, readonly number[]> = new Map();
  for (let stretch: number = 0; stretch + 1 < seconds.length; ++stretch) {
    const [begin, end]: readonly (readonly number[])[] = [
      [...path.subarray(3 * stretch, 3 * stretch + 3)],
      [...path.subarray(3 * stretch + 3, 3 * stretch + 6)],
    ];
    segBox[0] = Math.min(begin[0]!, end[0]!);
    segBox[1] = Math.min(begin[1]!, end[1]!);
    segBox[2] = Math.min(begin[2]!, end[2]!);
    segBox[3] = Math.max(begin[0]!, end[0]!);
    segBox[4] = Math.max(begin[1]!, end[1]!);
    segBox[5] = Math.max(begin[2]!, end[2]!);
    function weigh(cell: number, share: number): readonly number[] {
      return weighCell(rest, cornersOf(cell), mix(begin, end, share));
    }
    const candidates: number[] = tree ? [...findBoxes(tree, triBoxes, segBox, 0)] : [];
    candidates.sort((a, b) => a - b);
    const nextEndWeights: Map<number, readonly number[]> = new Map();
    const over: IOver[] = [];
    for (let idx: number = 0; idx < candidates.length; ++idx) {
      const cell: number = candidates[idx]!;
      const corners: readonly number[] = cornersOf(cell);
      const first: readonly number[] = prevEndWeights.get(cell) ?? weighCell(rest, corners, begin);
      const second: readonly number[] = weighCell(rest, corners, end);
      nextEndWeights.set(cell, second);
      let [from, to]: [number, number] = [0, 1];
      for (const [k, value] of first.entries()) {
        const rate: number = second[k] - value;
        if (rate > 0) from = Math.max(from, -value / rate);
        else if (rate < 0) to = Math.min(to, -value / rate);
        else if (value < 0) to = -Infinity;
      }
      if (to - from <= NONE) continue;
      const middle: number = (from + to) / 2;
      const apart: number = distance(
        mix(begin, end, middle),
        lay(corners, weighCell(rest, corners, mix(begin, end, middle))),
      );
      if (apart <= longest[cell]!)
        over.push({ cell, from, to, apart });
    }
    prevEndWeights = nextEndWeights;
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
