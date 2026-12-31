import { AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";

import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import { boundPoints } from "./boundPoints";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
import { liesOver } from "./liesOver";
import { measurePair } from "./measurePair";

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
  if (over.size === 0) return;
  const lowers: number[][] = Array.from({ length: count }, () => []);
  for (const pair of over) lowers[Math.floor(pair / count)]!.push(pair % count);
  // Every lower sheet has already been lifted by the time anything rests on it.
  const supports = new Map<number, ReturnType<typeof support>>();
  const weights: Float64Array = new Float64Array(3);
  // What lies on more sheets lies higher.
  const order: readonly number[] = [...matters.keys()].sort(
    (a, b) => lowers[a].length - lowers[b].length || a - b,
  );
  for (const upper of order)
    for (
      const lower of
      lowers[upper].sort(
        (a, b) => lowers[a].length - lowers[b].length || a - b,
      )
    )
      lift(upper, lower);

  function support(lower: number) {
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
    const stride: number = places.length / 3 + 1;
    const borders: ReadonlySet<number> = listBorders(triangles, stride);
    const around: Float64Array = boundPoints(
      [places],
      triangles,
      triangles.map(() => 0),
    );
    const tree: IBoxTree = buildBoxTree(around);
    return { triangles, tree, around, spacing, borders, stride };
  }

  function lift(upper: number, lower: number): void {
    let shape = supports.get(lower);
    if (!shape) {
      shape = support(lower);
      supports.set(lower, shape);
    }
    const { triangles, tree, around, spacing, borders, stride } = shape;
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
        (one) => [places[3 * one], places[3 * one + 1], places[3 * one + 2]],
      );
      closestPointOnTriangle(
        s[0],
        s[1],
        s[2],
        p[0],
        p[1],
        p[2],
        q[0],
        q[1],
        q[2],
        r[0],
        r[1],
        r[2],
        weights,
      );
      const [u, v]: readonly (readonly number[])[] = [q, r].map((one) =>
        one.map((value, axis) => value - p[axis]),
      );
      const out: readonly number[] = [
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
      ];
      const size: number = Math.sqrt(
        out[0] * out[0] + out[1] * out[1] + out[2] * out[2],
      );
      if (size === 0) return null;
      const corners: readonly number[] = [a, b, c];
      // A place on an edge has no weight at the corner across from it.
      if (
        weights.some(
          (weight, k) => weight === 0 && borders.has(nameSide(corners[(k + 1) % 3]!, corners[(k + 2) % 3]!, stride)),
        )
      )
        return null;
      const foot: readonly number[] = [0, 1, 2].map(
        (axis) => weights[0] * p[axis] + weights[1] * q[axis] + weights[2] * r[axis],
      );
      const arm: readonly number[] = foot.map((value, axis) => s[axis] - value);
      const far: number = Math.sqrt(
        arm[0] * arm[0] + arm[1] * arm[1] + arm[2] * arm[2],
      );
      const normal: readonly number[] = out.map((value) => value / size);
      const up: number = arm[0] * normal[0] +
        arm[1] * normal[1] +
        arm[2] * normal[2];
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

function nameSide(a: number, b: number, stride: number): number {
  return a < b ? a * stride + b : b * stride + a;
}

/** Sides that belong to one triangle alone. */
function listBorders(
  triangles: readonly (readonly [number, number, number])[],
  stride: number,
): ReadonlySet<number> {
  const counts: Map<number, number> = new Map();
  for (const [a, b, c] of triangles) {
    const k0: number = nameSide(a, b, stride);
    const k1: number = nameSide(b, c, stride);
    const k2: number = nameSide(c, a, stride);
    counts.set(k0, (counts.get(k0) ?? 0) + 1);
    counts.set(k1, (counts.get(k1) ?? 0) + 1);
    counts.set(k2, (counts.get(k2) ?? 0) + 1);
  }
  const borders: Set<number> = new Set();
  for (const [key, times] of counts) if (times === 1) borders.add(key);
  return borders;
}

/** Sum the lengths of the sides of all triangles, metres. */
function measureSides(
  triangles: readonly (readonly [number, number, number])[],
  places: Float64Array,
): number {
  let sum: number = 0;
  for (const [a, b, c] of triangles)
    for (const [from, to] of [[a, b], [b, c], [c, a]] as const)
      sum += measurePair(places, to, from);
  return sum;
}
