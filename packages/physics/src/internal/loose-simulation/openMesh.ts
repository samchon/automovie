import { AutoMovieGeometryDisjointSetOperations as DisjointSet } from "@automovie/geometry";

import type { ILooseMesh } from "./ILooseMesh";
import type { IMeshChange } from "./IMeshChange";
import { labelPieces } from "./labelPieces";

/**
 * Part a mesh along its sides whose second has come.
 *
 * The cells around a point are sorted into groups that hold together by sides that are not
 * cut. The group of the first cell keeps the point, and each other one gets a copy of it. A
 * point at the tip of a cut has one group and stays whole, so the side at the tip waits for
 * the next one.
 *
 * A piece that has no point of the rig would be a crumb. The first cut side beside it stays
 * closed for ever.
 *
 * @param known How many points the rig declares.
 */
export function openMesh(
  mesh: ILooseMesh,
  known: number,
  second: number,
): IMeshChange {
  const count: number = mesh.parents.length;
  const width: number = mesh.cells.length / count;
  /** One number for a side, whatever its direction. */
  function keyOf(a: number, b: number): number {
    return Math.min(a, b) * mesh.count + Math.max(a, b);
  }
  /** The cells that have both ends of a side. */
  const holders: Map<number, number[]> = new Map(
    mesh.sides.map(({ a, b }) => [keyOf(a, b), []]),
  );
  const around: Map<number, number[]> = new Map(
    mesh.sides.flatMap(({ a, b }) => [
      [a, []],
      [b, []],
    ]),
  );
  for (let cell: number = 0; cell < count; ++cell)
    for (let one: number = width * cell; one < width * (cell + 1); ++one) {
      around.get(mesh.cells[one])?.push(cell);
      for (let other: number = one; other < width * (cell +
        1); ++other)
        holders.get(keyOf(mesh.cells[one], mesh.cells[other]))?.push(cell);
    }

  const due: ILooseMesh.ISide[] = mesh.sides.filter(
    (side) => side.second <= second,
  );
  for (;;) {
    const cells: Uint32Array = mesh.cells.slice();
    const origins: number[] = Array.from(
      { length: mesh.count },
      (_, point) => point,
    );
    const copies: (readonly [number, number])[] = [];
    const cut: ReadonlySet<number> = new Set(
      due.map(({ a, b }) => keyOf(a, b)),
    );
    for (const point of new Set(due.flatMap(({ a, b }) => [a, b]))) {
      const own: readonly number[] = around.get(point)!;
      const beside: Map<number, number> = new Map();
      const links: [number, number][] = [];
      for (const [index, cell] of own.entries())
        for (let at: number = width * cell; at < width * (cell + 1); ++at) {
          const other: number = cells[at];
          // The pieces of a cord hold together by the point itself, all others by a side.
          if (
            (other ===
            point) !== (width ===
            2) ||
            cut.has(keyOf(point, origins[other]))
          )
            continue;
          const first: number | undefined = beside.get(other);
          if (first === undefined) beside.set(other, index);
          else links.push([first, index]);
        }
      const groups: readonly number[] = DisjointSet.labelDisjointSet(
        own.length,
        links,
      );
      const names: Map<number, number> = new Map([[0, point]]);
      for (const [index, cell] of own.entries()) {
        if (!names.has(groups[index])) {
          const copy: number = origins.push(point) - 1;
          for (const other of names.values()) copies.push([other, copy]);
          names.set(groups[index], copy);
        }
        for (let at: number = width *
          cell; at < width * (cell +
          1); ++at)
          if (
          cells[at] ===
          point
        )
          cells[at] = names.get(groups[index])!;
      }
    }

    const pieces: readonly number[] = labelPieces(cells, width, origins.length);
    const crumb: number = due.findIndex(({ a, b }) =>
      holders.get(keyOf(a, b))!.some(
        (cell) => pieces[cells[width * cell]] >= known,
      ),
    );
    if (crumb >= 0) {
      due.splice(crumb, 1);
      continue;
    }

    /** Find the ends of a side in the new numbers, or `null` when it lies open. */
    function follow(side: ILooseMesh.ISide): ILooseMesh.ISide | null {
      const ends: readonly (readonly [number, number])[] = holders.get(keyOf(side.a, side.b))!.map(
        (cell) => {
          const [a, b]: readonly number[] = [side.a, side.b].map(
            (end) => cells[mesh.cells.indexOf(end, width * cell)],
          );
          return [a, b];
        },
      );
      if (ends.length < width - 1) return null;
      const [[a, b]] = ends;
      return ends.every((one) => one[0] === a && one[1] === b)
        ? { ...side, a, b }
        : null;
    }
    function trace<T extends Uint32Array | Float64Array>(values: T, out: T): T {
      for (let k: number = 0; k < out.length; ++k)
        out[k] = values[3 * origins[Math.floor(k / 3)] +
        (k %
        3)];
      return out;
    }
    const waiting: readonly ILooseMesh.ISide[] = mesh.sides.filter(
      (side) => side.second > second,
    );
    return {
      copies, cells: Uint32Array.from({ length: count }, (_, cell) => cell),
      points: Uint32Array.from({ length: 3 * origins.length }, (_, k) => origins[Math.floor(k / 3)]),
      weights: Float64Array.from({ length: 3 * origins.length }, (_, k) => (k % 3 === 0 ? 1 : 0)),
      mesh: {
        ...mesh, cells, count: origins.length,
        // Of a cut that is due only what still holds together waits: beside a tip.
        sides: [...(width === 2 ? [] : due), ...waiting].flatMap((side) => follow(side) ?? []),
        points: trace(mesh.points, new Uint32Array(3 * origins.length)), weights: trace(mesh.weights, new Float64Array(3 * origins.length)),
      },
    };
  }
}
