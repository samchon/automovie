import {
  AutoMovieGeometryMath,
  AutoMovieGeometryTriangleGeometryOperations,
} from "@automovie/geometry";

import type { IBoxTree } from "../loose-simulation/IBoxTree";
import { boundPoints } from "../loose-simulation/boundPoints";
import { buildBoxTree } from "../loose-simulation/buildBoxTree";
import { findBoxes } from "../loose-simulation/findBoxes";
import { refitBoxTree } from "../loose-simulation/refitBoxTree";
import { shareNearest } from "../loose-simulation/shareNearest";

const { closestPointOnTriangle } = AutoMovieGeometryTriangleGeometryOperations;

/**
 * Take a cloth out of itself before it is solved.
 *
 * This is the intersection contour minimization of Volino and Magnenat-Thalmann
 * 2006: where an edge passes through a face, both move so that the
 * line in which the two sheets cross becomes shorter. Features
 * that come too close also move apart in each round. Each vertex moves by the weighted mean
 * of what its contacts ask for, in which a crossing outweighs what would keep it.
 *
 * @param points `XYZ` triples per particle, moved in place.
 * @param faces Particle triples.
 * @param thickness Metres that the cloth keeps from itself.
 * @param clear Move the particles that a round moved back out of the body.
 * @returns Whether the cloth still crosses itself.
 * @reference [Newton](https://github.com/newton-physics/newton): intersection contour
 *   untangling and proximity repulsion for self-crossing cloth
 */
export function untangleGarmentStart(props: {
  points: Float64Array;
  faces: readonly number[];
  thickness: number;
  clear: (moved: ReadonlySet<number>) => void;
}): boolean {
  const { points, faces, thickness, clear } = props;
  const count: number = points.length / 3;
  const triangles: (readonly number[])[] = [];
  /** The edges of each face, by their place in `edges`. */
  const sides: string[][] = [];
  const edges: Map<string, IEdge> = new Map();
  for (let f: number = 0; f < faces.length; f += 3) {
    const face: readonly number[] = faces.slice(f, f + 3);
    triangles.push(face);
    const own: string[] = [];
    sides.push(own);
    for (const [k, a] of face.entries()) {
      const b: number = face[(k + 1) % 3]!;
      const key: string = a < b ? `${a}:${b}` : `${b}:${a}`;
      if (!edges.has(key)) edges.set(key, { ends: [a, b], wings: [] });
      edges.get(key)!.wings.push(face[(k + 2) % 3]!);
      own.push(key);
    }
  }
  /** Distance at which two features no longer ask for more. */
  const wide: number = 2 * thickness;
  /** Metres that a crossing edge and face move apart in one round. */
  const travel: number = TRAVEL * [...edges.values()].reduce((sum, { ends: [a, b] }) => {
    const [p, q] = [read(a), read(b)];
    return sum + AutoMovieGeometryMath.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!);
  }, 0) / edges.size;
  const zeroMargins: readonly number[] = triangles.map(() => 0);
  const wideMargins: readonly number[] = triangles.map(() => wide);
  const tree: IBoxTree = buildBoxTree(boundTriangles(zeroMargins));
  function boundTriangles(margins: readonly number[]): Float64Array {
    return boundPoints([points], triangles, margins);
  }
  /** Prepare a reader of the faces whose boxes come as near to that of some particles, where everything lies now. */
  function searchNear(
    margins: readonly number[],
  ): (particles: readonly number[], visit: (face: number) => void) => void {
    const boxes: Float64Array = boundTriangles(margins);
    refitBoxTree(tree, boxes);
    return (particles, visit): void => {
      for (const face of findBoxes(tree, boxes, boundPoints([points], [particles], [0]), 0)) visit(face);
    };
  }
  const moves: Float64Array = new Float64Array(points.length);
  const shares: Float64Array = new Float64Array(count);
  const freshFlags: boolean[] = Array.from({ length: count }, () => false);
  /** Where the last round read the particles. A pair of which none has moved since lies as it did. */
  const seen: Float64Array = new Float64Array(points.length).fill(NaN);
  const move = (
    i: number,
    share: number,
    by: number,
    way: ArrayLike<number>,
  ): void => {
    for (let k: number = 0; k < 3; ++k)
      moves[3 * i +
      k]! += share * by * way[k]!;
    shares[i]! += share;
  };

  for (let round: number = 0; round < ROUNDS; ++round) {
    moves.fill(0);
    shares.fill(0);
    const fresh: readonly boolean[] = readFresh();
    const close: boolean = separate(fresh);
    const crossed: boolean = shorten(fresh);
    if (!close && !crossed) {
      // The first round has read all of it.
      if (round === 0) return false;
      break;
    }
    const moved: Set<number> = new Set();
    for (let i: number = 0; i < count; ++i) {
      const share: number = shares[i]!;
      if (!share) continue;
      moved.add(i);
      const base: number = 3 * i;
      points[base] = points[base]! + moves[base]! / share;
      points[base + 1] = points[base + 1]! + moves[base + 1]! / share;
      points[base + 2] = points[base + 2]! + moves[base + 2]! / share;
    }
    if (moved.size > 0) clear(moved);
  }
  // A pair that was moved back to where it was crosses still, though no round reads it again.
  seen.fill(NaN);
  return shorten(readFresh());

  /** Tell which particles have moved since the last round, and note where all lie now. */
  function readFresh(): readonly boolean[] {
    for (let i: number = 0; i < count; ++i) {
      const base: number = 3 * i;
      freshFlags[i] =
        points[base] !== seen[base] ||
        points[base + 1] !== seen[base + 1] ||
        points[base + 2] !== seen[base + 2];
    }
    seen.set(points);
    return freshFlags;
  }
  /** Move an edge and a face that cross toward the end of their crossing. */
  function shorten(fresh: readonly boolean[]): boolean {
    let found: boolean = false;
    const near = searchNear(zeroMargins);
    for (const edge of edges.values())
      if (fresh[edge.ends[0]] || fresh[edge.ends[1]])
        near(edge.ends, (slot) => part(edge, triangles[slot]!));
    // What stood still meets only the faces that moved.
    for (const face of triangles)
      if (face.some((i) => fresh[i])) {
        const met: Set<string> = new Set();
        near(face, (slot): void => {
          for (const key of sides[slot]!) met.add(key);
        });
        for (const key of met) {
          const edge: IEdge = edges.get(key)!;
          if (!fresh[edge.ends[0]] && !fresh[edge.ends[1]]) part(edge, face);
        }
      }
    return found;

    function part(
      { ends: [a, b], wings }: IEdge,
      face: readonly number[],
    ): void {
      if (face.includes(a) || face.includes(b)) return;
      const [p, q] = [read(a), read(b)];
      const [x, y, z] = face.map(read) as [number[], number[], number[]];
      const normal: number[] | null = unit(cross(minus(y, x), minus(z, x)));
      if (!normal) return;
      const [d, e] = [dot(normal, minus(p, x)), dot(normal, minus(q, x))];
      if (d * e >= 0) return;
      const t: number = d / (d - e);
      const hit: number[] = p.map((v, k) => v + t * (q[k]! - v));
      const weights: number[] = spread(x, y, z, hit);
      if (weights.some((w) => w < BORDER)) return;
      const along: number[] = unit(minus(p, q))!;
      const slope: number = dot(along, normal);
      const way: number[] = [0, 0, 0];
      for (const wing of wings) {
        const off: number[] = minus(read(wing), hit);
        const own: number[] | null = unit(
          cross(minus(q, p), minus(read(wing), p)),
        );
        let line: number[] | null = own && unit(cross(normal, own));
        if (!line) continue;
        // The crossing runs from the edge into the face that hangs on it.
        if (dot(cross(along, line), cross(along, off)) < 0)
          line = line.map((
          v,
        ) => -v);
        const turn: number = 2 * dot(along, line) / slope;
        for (let k: number = 0; k < 3; ++k)
          way[k]! += line[k]! - turn * normal[k]!;
      }
      const out: number[] | null = unit(way);
      if (!out) return;
      found = true;
      const all: number[] = [1 - t, t, ...weights.map((w) => -w)];
      const square: number = all.reduce((sum, w) => sum + w * w, 0);
      for (const [k, i] of [a, b, ...face].entries())
        move(i, CROSSING, all[k]! * travel / square, out);
    }
  }
  /** Move the features of a pair apart that come closer than the cloth is thick. */
  function separate(fresh: readonly boolean[]): boolean {
    let found: boolean = false;
    const near = searchNear(wideMargins);
    const weights: Float64Array = new Float64Array(3);
    for (let i: number = 0; i < count; ++i) if (fresh[i]) near([i], (slot) => raise(i, triangles[slot]!));
    // What stood still meets only the faces that moved.
    for (const face of triangles)
      if (face.some((i) => fresh[i])) {
        const met: Set<number> = new Set();
        near(face, (slot): void => {
          for (const i of triangles[slot]!) if (!fresh[i]) met.add(i);
        });
        for (const i of met) raise(i, face);
      }
    const isFresh = ({ ends: [a, b] }: IEdge): boolean => fresh[a]! || fresh[b]!;
    for (const [key, edge] of edges) {
      if (!isFresh(edge)) continue;
      const { ends: [a, b] } = edge;
      const met: Set<string> = new Set();
      near([a, b], (slot): void => {
        // Of two edges that moved the one with the later key asks.
        for (const other of sides[slot]!) if (other < key || !isFresh(edges.get(other)!)) met.add(other);
      });
      for (const other of met) {
        const [c, d] = edges.get(other)!.ends;
        if (a === c || a === d || b === c || b === d) continue;
        const [s, t] = shareNearest(...([a, b, c, d].map(read) as unknown as Parameters<typeof shareNearest>));
        if (Number.isFinite(s) && Number.isFinite(t)) part([a, b, c, d], [1 - s, s, t - 1, -t], SIDE);
      }
    }
    return found;

    /** Move a corner and a face apart. */
    function raise(i: number, face: readonly number[]): void {
      if (face.includes(i)) return;
      const [p, a, b, c] = [i, ...face].map(read) as [number[], number[], number[], number[]];
      closestPointOnTriangle(
        p[0]!, p[1]!, p[2]!, a[0]!, a[1]!, a[2]!, b[0]!, b[1]!, b[2]!, c[0]!, c[1]!, c[2]!, weights,
      );
      part([i, ...face], [1, -weights[0]!, -weights[1]!, -weights[2]!], CORNER);
    }
    /** Ask the corners of two features to move their nearest places apart. */
    function part(
      corners: readonly number[],
      shares: readonly number[],
      stiffness: number,
    ): void {
      const apart: number[] = [0, 1, 2].map((k) =>
        corners.reduce((sum, i, corner) => sum + shares[corner]! * points[3 * i + k]!, 0),
      );
      const gap: number = AutoMovieGeometryMath.hypot(apart[0]!, apart[1]!, apart[2]!);
      if (!gap || gap >= wide) return;
      // Half of the reach is left over, so that the cloth starts with a weak contact.
      if (gap < (thickness + wide) / 2) found = true;
      const square: number = shares.reduce((sum, share) => sum + share * share, 0);
      const out: number[] = apart.map((value) => value / gap);
      for (const [corner, i] of corners.entries())
        if (shares[corner])
          move(i, stiffness, (shares[corner]! * (wide - gap)) / square, out);
    }
  }
  function read(i: number): number[] {
    return [points[3 * i]!, points[3 * i + 1]!, points[3 * i + 2]!];
  }
}
/** Share of a mean edge that a crossing edge and face move apart in one round, twice the source's contact thickness at its mesh. */
const TRAVEL: number = 1 / 2;
/** Least share of a face's corner at a crossing, as the source leaves out a hit on its border. */
const BORDER: number = 1e-2;
/** How much a crossing counts in a vertex's mean, and features that come too close, the source's `stiff_ef`, `stiff_vf` and `stiff_ee`. */
const CROSSING: number = 1;
const CORNER: number = 0.5;
const SIDE: number = 0.1;

/** Most rounds over the cloth, as `clearGarmentStart` has them. A guess. */
const ROUNDS: number = 40;

interface IEdge {
  readonly ends: readonly [number, number];
  /** The third corner of each face on the edge. */
  readonly wings: number[];
}

/** Shares of a triangle's corners at a point of its plane. */
function spread(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  p: readonly number[],
): number[] {
  const [u, v, w] = [minus(b, a), minus(c, a), minus(p, a)];
  const [uu, uv, vv, wu, wv] = [
    dot(u, u),
    dot(u, v),
    dot(v, v),
    dot(w, u),
    dot(w, v),
  ];
  const area: number = uu * vv - uv * uv;
  const [second, third] = [
    (vv * wu - uv * wv) / area,
    (uu * wv - uv * wu) / area,
  ];
  return [1 - second - third, second, third];
}
function minus(a: readonly number[], b: readonly number[]): number[] {
  return a.map((v, k) => v - b[k]!);
}
function dot(a: readonly number[], b: readonly number[]): number {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}
function cross(a: readonly number[], b: readonly number[]): number[] {
  return [
    a[1]! * b[2]! - a[2]! * b[1]!,
    a[2]! * b[0]! - a[0]! * b[2]!,
    a[0]! * b[1]! - a[1]! * b[0]!,
  ];
}
/**
 * The direction of a vector, or null for one too short to have any: at coordinates of metres a
 * difference below 1e-12 holds hardly more than their rounding.
 */
function unit(a: readonly number[]): number[] | null {
  const length: number = AutoMovieGeometryMath.hypot(a[0]!, a[1]!, a[2]!);
  return length < 1e-12 ? null : a.map((v) => v / length);
}
