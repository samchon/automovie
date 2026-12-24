import { AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";

import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import { boundPoints } from "./boundPoints";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
import { liesOver } from "./liesOver";

const { closestPointOnTriangle } = AutoMovieGeometryTriangleGeometryOperations;

/**
 * Lay each sheet that is stated to lie on others outside of them, the lowest ones first.
 *
 * The side of the lower sheet on which most points of the upper one begin is the outer one. A point on the other
 * side of it, or nearer than both are thick, goes along the normal there to that distance. A point farther away
 * than the lower sheet has its own points apart lies somewhere else, and so does one beside its edge.
 *
 * It only lays the begin. The triangles of the lower sheet have to be turned alike, as those of one surface are.
 *
 * @param places Places of all points, which are changed.
 */
export function layOver(
  { matters, radii }: Pick<ILooseCase, "matters" | "radii">,
  places: Float64Array,
): void {
  const { length: count } = matters;
  const over: ReadonlySet<number> = liesOver(matters);
  const lowers: readonly (readonly number[])[] = matters.map((_, upper) =>
    [...matters.keys()].filter((lower) => over.has(upper * count + lower)),
  );
  // What lies on more sheets lies higher.
  const order: readonly number[] = [...matters.keys()].sort(
    (a, b) => lowers[a].length - lowers[b].length || a - b,
  );
  for (const upper of order)
    for (
      const lower of
      [...lowers[upper]].sort(
        (a, b) => lowers[a].length - lowers[b].length || a - b,
      )
    )
      lift(upper, lower);

  function lift(upper: number, lower: number): void {
    const { first: base, mesh: { cells } } = matters[lower];
    const triangles: readonly (readonly [number, number, number])[] = Array.from(
      { length: cells.length / 3 },
      (_, cell) => [
        base + cells[3 * cell],
        base + cells[3 * cell + 1],
        base + cells[3 * cell + 2],
      ],
    );
    const spacing: number = measureSides(triangles, places) /
      Math.max(1, 3 * triangles.length);
    const borders: ReadonlySet<string> = listBorders(triangles);
    const around: Float64Array = boundPoints(
      [places],
      triangles,
      triangles.map(() => 0),
    );
    const tree: IBoxTree = buildBoxTree(around);
    const { first, count: own } = matters[upper];
    const points: readonly number[] = Array.from(
      { length: own },
      (_, point) => first + point,
    );
    const asked: Float64Array = boundPoints(
      [places],
      points.map((point) => [point]),
      points.map(() => spacing),
    );
    const found: (ISpot & { readonly point: number })[] = [];
    for (const [k, point] of points.entries()) {
      let nearest: ISpot | null = null;
      for (const cell of findBoxes(tree, around, asked, k)) {
        const spot: ISpot | null = readSpot(triangles[cell], point);
        if (
          spot &&
          Math.abs(spot.height) <= spacing &&
          (!nearest || Math.abs(spot.height) < Math.abs(nearest.height))
        )
          nearest = spot;
      }
      if (nearest) found.push({ ...nearest, point });
    }
    const outer: number = found.reduce(
      (sum, { height }) => sum + Math.sign(height),
      0,
    ) < 0
      ? -1
      : 1;
    for (const { point, foot, normal, height, radius } of found) {
      const need: number = radius + radii[point];
      if (outer * height >= need) continue;
      places.set(
        foot.map((value, axis) => value + outer * need * normal[axis]),
        3 * point,
      );
    }

    /** Where a point stands over a triangle, or `null` beside the edge of the sheet. */
    function readSpot(
      [a, b, c]: readonly [number, number, number],
      point: number,
    ): ISpot | null {
      const [p, q, r, s]: readonly (readonly number[])[] = [a, b, c, point].map(
        (one) => [...places.subarray(3 * one, 3 * one + 3)],
      );
      const weights: Float64Array = new Float64Array(3);
      closestPointOnTriangle(s[0], s[1], s[2], p[0], p[1], p[2], q[0], q[1], q[2], r[0], r[1], r[2], weights);
      const [u, v]: readonly (readonly number[])[] = [q, r].map((one) =>
        one.map((value, axis) => value - p[axis]),
      );
      const out: readonly number[] = [
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
      ];
      const size: number = Math.sqrt(out[0] ** 2 + out[1] ** 2 + out[2] ** 2);
      if (!(size > 0)) return null;
      const corners: readonly number[] = [a, b, c];
      // A place on an edge has no weight at the corner across from it.
      if (
        weights.some(
          (weight, k) => weight === 0 && borders.has(nameSide(corners[(k + 1) % 3], corners[(k + 2) % 3])),
        )
      )
        return null;
      const foot: readonly number[] = [0, 1, 2].map(
        (axis) => weights[0] * p[axis] + weights[1] * q[axis] + weights[2] * r[axis],
      );
      const arm: readonly number[] = foot.map((value, axis) => s[axis] - value);
      const far: number = Math.sqrt(arm[0] ** 2 + arm[1] ** 2 + arm[2] ** 2);
      const normal: readonly number[] = out.map((value) => value / size);
      const up: number = arm[0] * normal[0] + arm[1] * normal[1] + arm[2] * normal[2];
      return {
        foot,
        normal,
        height: up < 0 ? -far : far,
        radius: corners.reduce(
          (sum, corner, k) => sum + weights[k] * radii[corner],
          0,
        ),
      };
    }
  }
}

/** Where a point stands over a sheet. */
interface ISpot {
  /** The nearest place of the sheet, metres in the world. */
  readonly foot: readonly number[];

  /** The unit normal of the triangle there. */
  readonly normal: readonly number[];

  /** Metres from that place to the point, below 0 against the normal. */
  readonly height: number;

  /** Half of the thickness of the sheet there. */
  readonly radius: number;
}

function nameSide(a: number, b: number): string {
  return a < b ? `${a}/${b}` : `${b}/${a}`;
}

/** Sides that belong to one triangle alone. */
function listBorders(
  triangles: readonly (readonly [number, number, number])[],
): ReadonlySet<string> {
  const counts: Map<string, number> = new Map();
  for (const [a, b, c] of triangles)
    for (const name of [nameSide(a, b), nameSide(b, c), nameSide(c, a)])
      counts.set(name, (counts.get(name) ?? 0) + 1);
  return new Set(
    [...counts].flatMap(([name, times]) => (times === 1 ? [name] : [])),
  );
}

/** Sum the lengths of the sides of all triangles, metres. */
function measureSides(
  triangles: readonly (readonly [number, number, number])[],
  places: Float64Array,
): number {
  let sum: number = 0;
  for (const [a, b, c] of triangles)
    for (const [from, to] of [[a, b], [b, c], [c, a]] as const)
      sum += Math.sqrt(
        (places[3 * to] - places[3 * from]) ** 2 + (places[3 * to + 1] - places[3 * from + 1]) ** 2 + (places[3 * to + 2] - places[3 * from + 2]) ** 2,
      );
  return sum;
}
