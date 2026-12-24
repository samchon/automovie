import type { ILooseCut } from "./ILooseCut";
import type { ILooseMesh } from "./ILooseMesh";
import type { IMeshChange } from "./IMeshChange";
import { blendPoints } from "./blendPoints";
import { joinOrigins } from "./joinOrigins";
import { weighCell } from "./weighCell";

/** Share of a corner below which a place lies on the side across from it. It is rounding and no way. */
const SNAP: number = 1 / 1_073_741_824;

/**
 * Lay cuts into a mesh as sides, without parting it.
 *
 * Both ends of a cut become points: one on a side divides all cells at that side in two, and
 * one inside a triangle divides it in three. Then a side joins both, and it is noted with its
 * second. A place that is a point already makes no new one.
 *
 * @todo Divide the cells of a volume by the surface that an edge sweeps. Only cords and triangles are
 *   divided here. Volumes are not moved yet, and a cut of one is told where the changes are kept.
 *
 * @param rest Rest places of the points of the rig.
 * @param cuts Their cells are those of the given mesh.
 * @param spots Further places that become points.
 * @returns The change, and the point of each of these places.
 */
export function divideMesh(
  mesh: ILooseMesh,
  rest: Float64Array,
  cuts: readonly ILooseCut[],
  spots: readonly ILooseCut.ISpot[],
): IMeshChange & { readonly made: readonly number[] } {
  const width: number = mesh.cells.length / mesh.parents.length;
  const places: number[] = [...blendPoints(mesh, rest)];
  const origins: (readonly (readonly [number, number])[])[] = Array.from(
    { length: mesh.count },
    (_, point) => [[point, 1]],
  );
  const cells: number[][] = Array.from(mesh.parents, (_, cell) => [
    ...mesh.cells.subarray(width * cell, width * (cell + 1)),
  ]);
  const from: number[] = cells.map((_, cell) => cell);
  let sides: ILooseMesh.ISide[] = [...mesh.sides];

  function born(
    corners: readonly number[],
    weights: readonly number[],
  ): number {
    for (let axis: number = 0; axis < 3; ++axis)
      places.push(corners.reduce((
      sum,
      corner,
      k,
    ) => sum + weights[k] * places[3 * corner + axis], 0));
    const sums: Map<number, number> = new Map();
    for (const [k, corner] of corners.entries())
      for (
      const [point, weight] of
      origins[corner]
    )
      sums.set(point, (sums.get(point) ?? 0) + weights[k] * weight);
    return origins.push([...sums].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 3)) -
      1;
  }
  function splitSide(a: number, b: number, share: number): number {
    const point: number = born([a, b], [1 - share, share]);
    for (
      let cell: number = 0, count: number = cells.length;
      cell < count;
      ++cell
    ) {
      const own: readonly number[] = cells[cell];
      if (!own.includes(a) || !own.includes(b)) continue;
      cells[cell] = own.map((corner) => (corner === b ? point : corner));
      cells.push(own.map((corner) => (corner === a ? point : corner)));
      from.push(from[cell]);
    }
    sides = sides.flatMap((side) => (Math.min(side.a, side.b) === Math.min(a, b) && Math.max(side.a, side.b) === Math.max(a, b)
      ? [{ ...side, a, b: point }, { ...side, a: point, b }] : [side]));
    return point;
  }
  function insert(cell: number, weights: readonly number[]): number {
    const [a, b, c]: readonly number[] = cells[cell];
    const point: number = born([a, b, c], weights);
    cells[cell] = [a, b, point];
    cells.push([b, c, point], [c, a, point]);
    from.push(from[cell], from[cell]);
    return point;
  }
  function place(spot: ILooseCut.ISpot): number {
    if ("point" in spot) return spot.point;
    let best: { readonly cell: number; readonly weights: readonly number[]; readonly deep: number } | null = null;
    for (const [cell, corners] of cells.entries()) {
      if (from[cell] !== spot.cell) continue;
      const weights: readonly number[] = weighCell(places, corners, spot.place);
      const deep: number = Math.min(...weights);
      if (!best || deep > best.deep) best = { cell, weights, deep };
    }
    const { cell, weights } = best!;
    const own: readonly number[] = weights.flatMap((weight, k) => (weight > SNAP
      ? [k]
      : []));
    const corners: readonly number[] = own.map((k) => cells[cell][k]);
    if (own.length === 1) return corners[0];
    if (own.length === 2)
      return splitSide(corners[0], corners[1], weights[own[1]] / (weights[own[0]] + weights[own[1]]));
    return insert(cell, weights);
  }

  for (const { from: begin, to, second, statement } of cuts) {
    const [a, b]: readonly number[] = [place(begin), place(to)];
    if (a === b && width > 2) continue;
    // Between both a side lies unless the matter between them was cut already.
    if (cells.some((own) => own.includes(a) && own.includes(b)))
      sides.push({ a, b, second, statement });
  }
  const made: readonly number[] = spots.map(place);
  const points: Uint32Array = new Uint32Array(3 * origins.length);
  const weights: Float64Array = new Float64Array(3 * origins.length);
  for (const [point, own] of origins.entries())
    for (let k: number = 0; k < 3; ++k) {
      points[3 * point + k] = (own[k] ?? own[0])[0];
      weights[3 * point + k] = own[k]?.[1] ?? 0;
    }
  const rig = joinOrigins(mesh, { points, weights });
  return {
    points,
    weights,
    made,
    copies: [],
    cells: Uint32Array.from(from),
    mesh: {
      count: origins.length,
      cells: Uint32Array.from(cells.flat()),
      parents: Uint32Array.from(from, (cell) => mesh.parents[cell]),
      ...rig,
      sides,
      laid: mesh.laid,
      parted: mesh.parted,
    },
  };
}
