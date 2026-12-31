import { AutoMovieGeometryDisjointSetOperations } from "@automovie/geometry";

import type { ILooseMesh } from "./ILooseMesh";
import type { IMeshChange } from "./IMeshChange";
import { cornersOfSide } from "./cornersOfSide";
import { keyOfFace } from "./keyOfFace";
import { labelPieces } from "./labelPieces";
import { listFaces } from "./listFaces";

/**
 * Part a mesh along its sides whose second has come.
 *
 * The cells around a point are sorted into groups that hold together by what two of them share there and is not
 * cut: the point itself in a cord, a side in a sheet, a face in a volume. The group of the first cell keeps the
 * point, and each other one gets a copy of it. A point at the tip of a cut has one group and stays whole, so
 * the side at the tip waits for the next one.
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
  function keyOf(corners: readonly number[]): number {
    return keyOfFace(corners, mesh.count);
  }
  /** What each cell can share, with its key. */
  const faces: readonly (readonly IFace[])[] = mesh.sides.length === 0
    ? []
    : Array.from({ length: count }, (_, cell) =>
        listFaces([
          ...mesh.cells.subarray(width * cell, width * (cell + 1)),
        ]).map((corners) => ({ corners, key: keyOf(corners) })),
      );
  /** The cells that have all corners of a side. */
  const holders: Map<number, number[]> = new Map(
    mesh.sides.map((side) => [keyOf(cornersOfSide(side)), []]),
  );
  const around: Map<number, number[]> = new Map(
    mesh.sides.flatMap((side) =>
      cornersOfSide(side).map((corner): [number, number[]] => [corner, []]),
    ),
  );
  for (const [cell, own] of faces.entries()) {
    for (const { key } of own) holders.get(key)?.push(cell);
    for (let at: number = width * cell; at < width * (cell + 1); ++at)
      around.get(mesh.cells[at])?.push(cell);
  }

  let due: ILooseMesh.ISide[] = mesh.sides.filter(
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
      due.map((side) => keyOf(cornersOfSide(side))),
    );
    for (const point of new Set(due.flatMap(cornersOfSide))) {
      const own: readonly number[] = around.get(point)!;
      const beside: Map<number, number> = new Map();
      const links: [number, number][] = [];
      for (const [index, cell] of own.entries())
        for (const { corners, key } of faces[cell]) {
          if (!corners.includes(point) || cut.has(key)) continue;
          const first: number | undefined = beside.get(key);
          if (first === undefined) beside.set(key, index);
          else links.push([first, index]);
        }
      const groups: readonly number[] = AutoMovieGeometryDisjointSetOperations.labelDisjointSet(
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
        for (let at: number = width * cell; at < width * (cell + 1); ++at)
          if (cells[at] === point) cells[at] = names.get(groups[index])!;
      }
    }

    if (due.length) {
      const pieces = [...labelPieces(cells, width, origins.length)];
      // Closing a side can only join pieces. A side already kept cannot
      // acquire a crumb later, so examine them once in declaration order.
      const left = new Map<number, number>();
      const incident = new Map<number, number>();
      for (const side of due) {
        const corners = cornersOfSide(side);
        const key = keyOf(corners);
        left.set(key, (left.get(key) ?? 0) + 1);
        for (const point of corners) incident.set(point, (incident.get(point) ?? 0) + 1);
      }
      function least(cell: number): number {
        let point = cells[width * cell]!;
        while (pieces[point] !== point) {
          pieces[point] = pieces[pieces[point]!]!;
          point = pieces[point]!;
        }
        return point;
      }
      function join(group: readonly number[]): void {
        if (group.length < 2) return;
        let first = least(group[0]!);
        for (let i = 1; i < group.length; ++i) {
          const next = least(group[i]!);
          pieces[Math.max(first, next)] = Math.min(first, next);
          first = Math.min(first, next);
        }
      }
      const kept = due.filter((side) => {
        const corners = cornersOfSide(side);
        const key = keyOf(corners);
        const beside = holders.get(key)!;
        if (!beside.some((cell) => least(cell) >= known)) return true;
        left.set(key, left.get(key)! - 1);
        if (left.get(key) === 0) join(beside);
        for (const point of corners) {
          incident.set(point, incident.get(point)! - 1);
          // An untouched point keeps a single number even on a pinched mesh.
          if (incident.get(point) === 0) join(around.get(point)!);
        }
        return false;
      });
      if (kept.length < due.length) {
        due = kept;
        continue;
      }
    }

    /** Find the corners of a side in the new numbers, or `null` when it lies open. */
    function follow(side: ILooseMesh.ISide): ILooseMesh.ISide | null {
      const corners: readonly number[] = cornersOfSide(side);
      const beside: readonly number[] = holders.get(keyOf(corners))!;
      // The only piece at the end of a cord holds its point. What else has one cell alone lies open.
      if (beside.length < Math.min(width - 1, 2)) return null;
      const [first, ...others]: readonly (readonly number[])[] = beside.map(
        (cell) =>
          corners.map(
            (corner) => cells[mesh.cells.indexOf(corner, width * cell)],
          ),
      );
      if (
        others.some((other) => other.some((corner, k) => corner !== first[k]))
      )
        return null;
      const [a, b, c]: readonly number[] = first;
      return { ...side, a, b, ...(c === undefined ? {} : { c }) };
    }
    function trace<T extends Uint32Array | Float64Array>(values: T, out: T): T {
      for (let k: number = 0; k < out.length; ++k)
        out[k] = values[3 * origins[Math.floor(k / 3)] + (k % 3)];
      return out;
    }
    const waiting: readonly ILooseMesh.ISide[] = mesh.sides.filter(
      (side) => side.second > second,
    );
    return {
      copies,
      cells: Uint32Array.from({ length: count }, (_, cell) => cell),
      points: Uint32Array.from({ length: 3 * origins.length }, (_, k) => origins[Math.floor(k / 3)]),
      weights: Float64Array.from({ length: 3 * origins.length }, (_, k) => (k % 3 === 0 ? 1 : 0)),
      mesh: {
        ...mesh,
        cells,
        count: origins.length,
        // Of a cut that is due only what still holds together waits: beside a tip.
        sides: [...(width === 2 ? [] : due), ...waiting].flatMap((side) => follow(side) ?? []),
        points: trace(mesh.points, new Uint32Array(3 * origins.length)),
        weights: trace(mesh.weights, new Float64Array(3 * origins.length)),
      },
    };
  }
}

/** What a cell can share with another one. */
interface IFace {
  readonly corners: readonly number[];
  readonly key: number;
}
