import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ILooseCrossing } from "./ILooseCrossing";
import { listCubicRoots } from "./listCubicRoots";

/**
 * List where an edge crosses the sides of a mesh within a step, in order of time.
 *
 * Edge and points go straight from their old to their new places. An edge and a side lie in
 * one plane when a cubic of the time is 0, and they cross when their nearest places there lie
 * on both. The same holds for an end of the edge and a triangle.
 *
 * @reference Provot, Collision and self-collision handling in cloth model dedicated to design
 *   garments, Computer Animation and Simulation, 1997: four points in one plane.
 */
export function listCrossings(
  { cells, width, rest, before, after }: IPassed,
  from: IEdge,
  to: IEdge,
): readonly ILooseCrossing[] {
  const found: ILooseCrossing[] = [];
  function placeAt(point: number, share: number): AutoMovieVector3Tuple {
    return along(
      (axis) => before[3 * point + axis] + share * (after[3 * point + axis] - before[3 * point + axis]),
    );
  }
  function endAt(end: 0 | 1, share: number): AutoMovieVector3Tuple {
    return along(
      (axis) => from[end][axis] + share * (to[end][axis] - from[end][axis]),
    );
  }
  function mix(values: readonly AutoMovieVector3Tuple[], weights: readonly number[]): AutoMovieVector3Tuple {
    return along((axis) =>
      values.reduce((sum, value, k) => sum + weights[k] * value[axis], 0),
    );
  }
  function restOf(
    points: readonly number[],
    weights: readonly number[],
  ): AutoMovieVector3Tuple {
    return mix(
      points.map((point) => along((axis) => rest[3 * point + axis])),
      weights,
    );
  }
  const ends: readonly AutoMovieVector3Tuple[] = [...from, ...to];
  const [low, high]: readonly AutoMovieVector3Tuple[] = [Math.min, Math.max].map((most) =>
    along((axis) => most(...ends.map((end) => end[axis]))),
  );
  /** Whether some points in a row stay beside the way of the edge along one axis. */
  function misses(
    points: ArrayLike<number>,
    from: number,
    count: number,
  ): boolean {
    for (let axis: number = 0; axis < 3; ++axis) {
      let [least, most]: [number, number] = [Infinity, -Infinity];
      for (let k: number = from; k < from + count; ++k) {
        const at: number = 3 * points[k]! + axis;
        least = Math.min(least, before[at]!, after[at]!);
        most = Math.max(most, before[at]!, after[at]!);
      }
      if (most < low[axis]! || least > high[axis]!) return true;
    }
    return false;
  }

  // A side that the edge may meet lies in no cell that it misses, so nothing is asked of the others.
  const near: number[] = [];
  for (let cell: number = 0; width * cell < cells.length; ++cell)
    if (!misses(cells, width * cell, width)) near.push(cell);
  const count: number = before.length / 3;
  const sides: Map<number, { readonly points: readonly [number, number]; readonly cells: number[] }> = new Map();
  for (const cell of near)
    for (let k: number = 0; k < (width === 2 ? 1 : width); ++k) {
      const [a, b]: [number, number] = [
        cells[width * cell + k],
        cells[width * cell + ((k + 1) % width)],
      ];
      const key: number = Math.min(a, b) * count + Math.max(a, b);
      const own = sides.get(key);
      if (own) own.cells.push(cell);
      else sides.set(key, { points: [a, b], cells: [cell] });
    }
  for (const { points, cells: own } of sides.values()) {
    if (misses(points, 0, 2)) continue;
    const [a, b]: readonly [number, number] = points;
    function lie(share: number): readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple] {
      return [
        placeAt(a, share),
        placeAt(b, share),
        endAt(0, share),
        endAt(1, share),
      ];
    }
    for (const share of listCubicRoots((at) => {
      const [p, q, r, s] = lie(at);
      return dot(cross(less(s, r), less(q, p)), less(p, r));
    })) {
      const [p, q, r, s] = lie(share);
      const [u, w] = nearest(p, q, r, s);
      if (u >= 0 && u <= 1 && w >= 0 && w <= 1)
        found.push({ share, cells: own, rest: restOf([a, b], [1 - u, u]), place: mix([p, q], [1 - u, u]) });
    }
  }
  if (width === 3) for (const cell of near) {
    const points: readonly number[] = [
      ...cells.subarray(3 * cell, 3 * cell + 3),
    ];
    for (const end of [0, 1] as const)
      for (const share of listCubicRoots((at) => {
        const [a, b, c]: readonly AutoMovieVector3Tuple[] = points.map((point) => placeAt(point, at));
        return dot(cross(less(b, a), less(c, a)), less(endAt(end, at), a));
      })) {
        const [a, b, c]: readonly AutoMovieVector3Tuple[] = points.map((point) =>
          placeAt(point, share),
        );
        const place: AutoMovieVector3Tuple = endAt(end, share);
        const normal: AutoMovieVector3Tuple = cross(less(b, a), less(c, a));
        const whole: number = dot(normal, normal);
        const [v, w]: readonly number[] = [
          dot(cross(less(place, a), less(c, a)), normal) / whole,
          dot(cross(less(b, a), less(place, a)), normal) / whole,
        ];
        if (v >= 0 && w >= 0 && v + w <= 1)
          found.push({ share, cells: [cell], rest: restOf(points, [1 - v - w, v, w]), place });
      }
  }
  return found.sort((a, b) => a.share - b.share || a.cells[0] - b.cells[0]);
}

/** Two ends of a straight edge, metres in the world. */
type IEdge = readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple];

/** The mesh of a part as an edge meets it over a step. */
interface IPassed {
  /** Points of each cell. */
  readonly cells: Uint32Array;

  /** Two for a cord, three for a sheet. */
  readonly width: number;

  /** Rest places of its points on the shape of the rig. */
  readonly rest: Float64Array;

  /** Its places at the begin of the step. */
  readonly before: Float64Array;

  /** Its places at the end of the step. */
  readonly after: Float64Array;
}

const { cross, dot, sub: less } = AutoMovieGeometrySolidVector;

/** A place of three values, each by the number of its axis. */
function along(read: (axis: number) => number): AutoMovieVector3Tuple {
  return [read(0), read(1), read(2)];
}

/** Shares of the nearest places of two lines that are not parallel. */
function nearest(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  c: AutoMovieVector3Tuple,
  d: AutoMovieVector3Tuple,
): readonly [number, number] {
  const [u, v, off] = [less(b, a), less(d, c), less(a, c)];
  const [uu, uv, vv, uo, vo]: readonly number[] = [
    dot(u, u),
    dot(u, v),
    dot(v, v),
    dot(u, off),
    dot(v, off),
  ];
  const share: number = (uv * vo - uo * vv) / (uu * vv - uv * uv);
  return [share, (uv * share + vo) / vv];
}
