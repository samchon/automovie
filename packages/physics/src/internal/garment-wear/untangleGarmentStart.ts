import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryTriangleGeometryOperations,
  AutoMovieGeometryVectorsOperations,
} from "@automovie/geometry";

import type { IBoxTree } from "../loose-simulation/IBoxTree";
import type { ILooseCharts } from "../loose-simulation/ILooseCharts";
import { boundPoints } from "../loose-simulation/boundPoints";
import { buildBoxTree } from "../loose-simulation/buildBoxTree";
import { findBoxes } from "../loose-simulation/findBoxes";
import { measureOnChart } from "../loose-simulation/measureOnChart";
import { refitBoxTree } from "../loose-simulation/refitBoxTree";
import { shareNearest } from "../loose-simulation/shareNearest";
import type { IGarmentStartIncident } from "./IGarmentStartIncident";
import { buildGarmentStartIncident } from "./buildGarmentStartIncident";

const { closestPointOnTriangle } = AutoMovieGeometryTriangleGeometryOperations;

/**
 * Take a cloth out of itself before it is solved.
 *
 * This is the intersection contour minimization of Volino and Magnenat-Thalmann
 * 2006: where an edge passes through a face, both move so that the
 * line in which the two sheets cross becomes shorter. Features
 * that come too close also move apart in each round, except the vertices of a crossing.
 * Each vertex moves by the weighted mean of what its contacts ask for.
 *
 * @param points `XYZ` triples per particle, moved in place.
 * @param faces Particle triples.
 * @param incident Existing face rows for the same topology, if available.
 * @param charts Flat pieces before sewing, for the same material distances as in the subsequent contact solve.
 * @param thickness Metres that the cloth keeps from itself.
 * @param clear Move the particles that a round moved back out of the body.
 * @param begins Receives the number of edge piercings before the first separating move.
 * @returns Where the cloth still crosses itself: the two particles of an edge, then the three of the face it goes through.
 * @reference [Newton](https://github.com/newton-physics/newton): intersection contour
 *   untangling and proximity repulsion for self-crossing cloth
 */
export function untangleGarmentStart(props: {
  points: Float64Array;
  faces: readonly number[];
  incident?: IGarmentStartIncident;
  charts?: () => ILooseCharts;
  thickness: number;
  clear: (moved: ReadonlySet<number>) => void;
  begins?: (crossings: number) => void;
}): (readonly number[])[] {
  const { points, faces, thickness, clear } = props;
  const count: number = points.length / 3;
  const triangles: (readonly number[])[] = [];
  /** The edges of each face, by their packed numeric key in `edges`. */
  const sides: number[][] = [];
  const edges: Map<number, IEdge> = new Map();
  for (let f: number = 0; f < faces.length; f += 3) {
    const face: readonly number[] = faces.slice(f, f + 3);
    triangles.push(face);
    const own: number[] = [];
    sides.push(own);
    for (let k: number = 0; k < 3; ++k) {
      const a: number = face[k]!;
      const b: number = face[(k + 1) % 3]!;
      const key: number = a < b ? a * count + b : b * count + a;
      let edge: IEdge | undefined = edges.get(key);
      if (edge === undefined) {
        edge = { ends: [a, b], wings: [] };
        edges.set(key, edge);
      }
      edge.wings.push(face[(k + 2) % 3]!);
      own.push(key);
    }
  }
  /** Distance at which two features no longer ask for more. */
  const wide: number = 2 * thickness;
  /** Metres that a crossing edge and face move apart in one round, twice the distance they keep as in the source. */
  const travel: number = 2 * wide;
  const margins: readonly number[] = triangles.map(() => 0);
  const boxes = boundPoints([points], triangles, margins);
  const tree: IBoxTree = buildBoxTree(boxes);
  let incident = props.incident;
  let hierarchy: { leaves: Int32Array; parents: Int32Array } | undefined;
  /** Visit the faces whose boxes come as near to that of some particles, where the last `readFresh` found everything. */
  function near(
    particles: readonly number[],
    margin: number,
    visit: (face: number) => void,
  ): void {
    for (
      const face of
      findBoxes(tree, boxes, boundPoints([points], [particles], [margin]), 0)
    )
      visit(face);
  }
  const moves: Float64Array = new Float64Array(points.length);
  const shares: Float64Array = new Float64Array(count);
  const freshFlags: boolean[] = new Array<boolean>(count).fill(true);
  /** Where the last round read the particles. A pair of which none has moved since lies as it did. */
  let seen: Float64Array | undefined;
  // A local patch still has to check every point once. After that, only
  // its own faces and points moved by that first check can move again.
  let rows: number[] | undefined;
  let all: boolean = true;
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

  /**
   * The particles of the features that cross in this round. They may lie on the wrong side, where
   * keeping them apart from what they went through would hold them.
   */
  const torn: boolean[] = Array.from({ length: count }, () => false);
  for (let round: number = 0; round < ROUNDS; ++round) {
    // The tree already encloses the first pose. Until a point moves
    // there is neither a previous pose to compare nor a tree to refit.
    if (seen) readFresh(seen);

    const crossed: number = shorten(freshFlags).length;
    if (round === 0) props.begins?.(crossed);
    const close: boolean = separate(freshFlags);
    if (!close && !crossed) {
      // The first round has read all of it.
      if (round === 0) return [];
      all = true;
      return shorten(freshFlags);
    }
    if (!seen && faces.length < count) {
      const patch = new Set(faces);
      for (let i = 0; i < count; ++i) if (shares[i]) patch.add(i);
      // Keep the same order of contact sums and clearance callbacks.
      rows = [...patch].sort((a, b) => a - b);
    }
    const size = rows?.length ?? count;
    seen ??= new Float64Array(3 * size);
    const moved: Set<number> = new Set();
    for (let row = 0; row < size; ++row) {
      const i = rows?.[row] ?? row;
      torn[i] = false;
      const share: number = shares[i]!;
      for (let axis = 0; axis < 3; ++axis) {
        const k = 3 * i + axis;
        const value = points[k]!;
        seen[3 * row + axis] = value;
        if (share) {
          points[k] = value + moves[k]! / share;
          moves[k] = 0;
        }
      }
      if (share) {
        moved.add(i);
        shares[i] = 0;
      }
    }
    if (moved.size > 0) clear(moved);
  }
  // A pair that was moved back to where it was crosses still, though no round reads it again.
  if (seen) readFresh(seen);
  all = true;
  return shorten(freshFlags);

  /** Mark particles that have moved since the last round and fit the boxes to them. */
  function readFresh(previous: Float64Array): void {
    const changed: number[] = [];
    const size = rows?.length ?? count;
    for (let row = 0; row < size; ++row) {
      const i = rows?.[row] ?? row;
      const base: number = 3 * i;
      freshFlags[i] =
        points[base] !== previous[3 * row] ||
        points[base + 1] !== previous[3 * row + 1] ||
        points[base + 2] !== previous[3 * row + 2];
      if (freshFlags[i]) changed.push(i);
    }
    all = changed.length === size;
    if (!changed.length) return;
    if (all || tree.nexts.length === 1) {
      boundPoints([points], triangles, margins, boxes);
      refitBoxTree(tree, boxes);
      return;
    }
    // Corrections can move neighbours via the clearance callback. Use
    // the actual changed coordinates, including those outside its input.
    incident ??= buildGarmentStartIncident(faces, count);
    const dirty = new Set<number>();
    for (const i of changed)
      for (let at = incident.offsets[i]!; at < incident.offsets[i + 1]!; ++at)
        dirty.add(incident.faces[at]!);
    if (!dirty.size) return;
    const selected = [...dirty];
    boundPoints([points], triangles, margins, boxes, selected);
    if (dirty.size === triangles.length) {
      refitBoxTree(tree, boxes);
      return;
    }
    if (!hierarchy) {
      const { nexts, order, firsts, counts } = tree;
      const leaves = new Int32Array(order.length);
      const parents = new Int32Array(nexts.length);
      parents[0] = -1;
      for (let node = 0; node < nexts.length; ++node) {
        const first = firsts[node]!;
        if (first < 0) {
          for (let child = node + 1; child < nexts[node]!; child = nexts[child]!)
            parents[child] = node;
        } else {
          for (let at = first; at < first + counts[node]!; ++at)
            leaves[order[at]!] = node;
        }
      }
      hierarchy = { leaves, parents };
    }
    const nodes = new Set<number>();
    for (const face of selected)
      for (let node = hierarchy.leaves[face]!; node >= 0 && !nodes.has(node); node = hierarchy.parents[node]!)
        nodes.add(node);
    refitBoxTree(tree, boxes, [...nodes].sort((a, b) => a - b));
  }
  /** Move an edge and a face that cross toward the end of their crossing. */
  function shorten(fresh: readonly boolean[]): (readonly number[])[] {
    const found: (readonly number[])[] = [];
    for (const edge of edges.values())
      if (all || fresh[edge.ends[0]] || fresh[edge.ends[1]])
        near(edge.ends, 0, (slot) => part(edge, triangles[slot]!));
    // What stood still meets only the faces that moved.
    if (all) return found;
    for (const face of triangles)
      if (face.some((i) => fresh[i])) {
        const met: Set<number> = new Set();
        near(face, 0, (slot): void => {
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
      const piercing = AutoMovieGeometryMeshInspectionOperations.readSegmentPiercing(
        p,
        q,
        [x, y, z],
      );
      if (!piercing) return;
      // A contour can be stationary or have no usable gradient and still intersect.
      found.push([a, b, ...face]);
      for (const i of [a, b, ...face]) torn[i] = true;
      const { point: hit, shares: weights } = piercing;
      const normal: number[] | null = unit(
        AutoMovieGeometryVectorsOperations.cross(AutoMovieGeometryVectorsOperations.subtract(y, x), AutoMovieGeometryVectorsOperations.subtract(z, x)),
      );
      const along: number[] | null = unit(AutoMovieGeometryVectorsOperations.subtract(p, q));
      if (!normal || !along) return;
      const slope: number = AutoMovieGeometryVectorsOperations.dot(along, normal);
      if (!slope) return;
      const way: number[] = [0, 0, 0];
      for (const wing of wings) {
        const off: readonly [number, number, number] = AutoMovieGeometryVectorsOperations.subtract(
          read(wing),
          hit,
        );
        const own: number[] | null = unit(
          AutoMovieGeometryVectorsOperations.cross(AutoMovieGeometryVectorsOperations.subtract(q, p), AutoMovieGeometryVectorsOperations.subtract(read(wing), p)),
        );
        let line: number[] | null = own && unit(AutoMovieGeometryVectorsOperations.cross(normal, own));
        if (!line) continue;
        // The crossing runs from the edge into the face that hangs on it.
        if (AutoMovieGeometryVectorsOperations.dot(AutoMovieGeometryVectorsOperations.cross(along, line), AutoMovieGeometryVectorsOperations.cross(along, off)) < 0)
          line = line.map((
          v,
        ) => -v);
        const turn: number = (2 * AutoMovieGeometryVectorsOperations.dot(along, line)) / slope;
        for (let k: number = 0; k < 3; ++k)
          way[k]! += line[k]! - turn * normal[k]!;
      }
      const out: number[] | null = unit(way);
      if (!out) return;
      const all: number[] = weights.map((w, i) => i < 2 ? w : -w);
      const square: number = all.reduce((sum, w) => sum + w * w, 0);
      for (const [k, i] of [a, b, ...face].entries())
        move(i, CROSSING, all[k]! * travel / square, out);
    }
  }
  /** Move the features of a pair apart that come closer than the cloth is thick. */
  function separate(fresh: readonly boolean[]): boolean {
    let found: boolean = false;
    const weights: Float64Array = new Float64Array(3);
    const size = rows?.length ?? count;
    for (let row = 0; row < size; ++row) {
      const i = rows?.[row] ?? row;
      if (fresh[i]) near([i], wide, (slot) => raise(i, triangles[slot]!));
    }
    // What stood still meets only the faces that moved.
    if (!all) for (const face of triangles)
      if (face.some((i) => fresh[i])) {
        const met: Set<number> = new Set();
        near(face, wide, (slot): void => {
          for (const i of triangles[slot]!) if (!fresh[i]) met.add(i);
        });
        for (const i of met) raise(i, face);
      }
    const isFresh = ({ ends: [a, b] }: IEdge): boolean => fresh[a]! ||
      fresh[b]!;
    for (const [key, edge] of edges) {
      if (!isFresh(edge)) continue;
      const { ends: [a, b] } = edge;
      const met: Set<number> = new Set();
      near([a, b], wide, (slot): void => {
        // Of two edges that moved the one with the later key asks.
        for (const other of sides[slot]!)
          if (other < key || !isFresh(edges.get(other)!))
            met.add(other);
      });
      for (const other of met) {
        const [c, d] = edges.get(other)!.ends;
        if (a === c || a === d || b === c || b === d) continue;
        const [s, t] = shareNearest(
          ...([a, b, c, d].map(read) as unknown as Parameters<typeof shareNearest>),
        );
        if (s >= 0 && s <= 1 && t >= 0 && t <= 1)
          part([a, b, c, d], [1 - s, s, t - 1, -t], SIDE);
      }
    }
    return found;

    /** Move a corner and a face apart. */
    function raise(i: number, face: readonly number[]): void {
      if (face.includes(i)) return;
      const [p, a, b, c] = [i, ...face].map(
        read,
      ) as [number[], number[], number[], number[]];
      closestPointOnTriangle(
        p[0]!,
        p[1]!,
        p[2]!,
        a[0]!,
        a[1]!,
        a[2]!,
        b[0]!,
        b[1]!,
        b[2]!,
        c[0]!,
        c[1]!,
        c[2]!,
        weights,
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
        corners.reduce(
          (sum, i, corner) => sum + shares[corner]! * points[3 * i + k]!,
          0,
        ),
      );
      const gap: number = AutoMovieGeometryMath.hypot(
        apart[0]!,
        apart[1]!,
        apart[2]!,
      );
      if (!gap || gap >= wide) return;
      // Across a narrow triangle the unstrained distance can be less than
      // the cloth's thickness. Only a fold or compression then brings the
      // two places closer. A different piece still keeps the full reach.
      const flat = props.charts
        ? measureOnChart(props.charts(), corners, shares)
        : null;
      const reach = flat === null ? wide : Math.min(wide, flat);
      if (gap >= reach) return;
      // Half of the reach is left over, so that the cloth starts with a weak contact.
      if (gap < (thickness + wide) / 2) found = true;
      const square: number = shares.reduce(
        (sum, share) => sum + share * share,
        0,
      );
      const out: number[] = apart.map((value) => value / gap);
      for (const [corner, i] of corners.entries())
        if (shares[corner] && !torn[i])
          move(i, stiffness, (shares[corner]! * (reach - gap)) / square, out);
    }
  }
  function read(i: number): number[] {
    return [points[3 * i]!, points[3 * i + 1]!, points[3 * i + 2]!];
  }
}
/** How much a crossing counts in a vertex's mean, and features that come too close, the source's `stiff_ef`, `stiff_vf` and `stiff_ee`. */
const CROSSING: number = 1;
const CORNER: number = 0.5;
const SIDE: number = 0.1;

/** Most rounds over the cloth, as `clearGarmentStart` has them. A bound on the work: what still crosses then is told. */
const ROUNDS: number = 40;

interface IEdge {
  readonly ends: readonly [number, number];
  /** The third corner of each face on the edge. */
  readonly wings: number[];
}

/**
 * The direction of a vector, or null for one too short to have any: at coordinates of metres a
 * difference below 1e-12 holds hardly more than their rounding.
 */
function unit(a: ArrayLike<number>): number[] | null {
  const length: number = AutoMovieGeometryMath.hypot(a[0]!, a[1]!, a[2]!);
  return length < 1e-12 ? null : [a[0]! / length, a[1]! / length, a[2]! / length];
}
