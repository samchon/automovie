import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ISmoothCartoonNormalsPiece } from "./ISmoothCartoonNormalsPiece";

/**
 * Average the normals of a surface over a length, joined across its pieces.
 *
 * Corners at one place, within ten micrometres, are one point, so neither a
 * texture seam nor the joint of two pieces shows. Heat flows along the edges for
 * one unit of time. A point that flows toward its neighbours' mean at the rate `r`
 * spreads by the variance `r e² / 2` along each direction of the surface, where
 * `e²` is the mean squared length of its edges, so the rate that reaches
 * `radius²` follows the mesh.
 *
 * Plain steps would need as many rounds as the highest rate. The flow is taken in
 * super steps of `s` Runge-Kutta-Legendre stages instead, each stable up to the rate
 * `(s² + s) / 4`, so the rounds grow with the length over the edge and not with its
 * square. The scheme is of first order: one super step would weaken a wave five
 * lengths long by a fifth too much, and four stay within a twentieth. A point whose
 * edges are shorter than a fourteenth of the length is held at the rate of `MOST`
 * stages and averages over fourteen of its edges.
 *
 * @reference Barla, Thollot and Markosian 2006, X-Toon: An extended toon shader, NPAR 127-132: toon shading takes the normals of an abstracted shape in place of the true ones; https://doi.org/10.1145/1124728.1124749
 * @reference Meyer, Balsara and Aslam 2012, A second-order accurate Super TimeStepping formulation for anisotropic thermal conduction, MNRAS 422(3) 2102-2115: the first-order scheme RKL1, its recursion and its stable step; https://doi.org/10.1111/j.1365-2966.2012.20744.x
 * @param pieces Pieces of one surface in one frame.
 * @param radius Standard deviation of the averaging, metres.
 * @returns The averaged unit normals of each piece's corners.
 */
export function smoothCartoonNormals(
  pieces: readonly ISmoothCartoonNormalsPiece[],
  radius: number,
  onTruncated?: (summary: {
    readonly requested: number;
    readonly achieved: number;
    readonly clampedVertices: number;
    readonly totalVertices: number;
  }) => void,
): Float32Array[] {
  let totalVertices: number = 0;
  let totalCorners: number = 0;
  const coordinates: ArrayLike<number>[] = [];
  const triangles: (ArrayLike<number> | null)[] = [];
  for (const { positions, indices } of pieces) {
    coordinates.push(positions);
    triangles.push(indices);
    totalVertices += positions.length / 3;
    totalCorners += indices?.length ?? positions.length / 3;
  }
  let capacity: number = 16;
  while (capacity < totalVertices * 2) capacity *= 2;
  const mask: number = capacity - 1;
  const buckets: Int32Array = new Int32Array(capacity).fill(-1);
  const nextWeld: Int32Array = new Int32Array(totalVertices).fill(-1);
  const gridX: Float64Array = new Float64Array(totalVertices);
  const gridY: Float64Array = new Float64Array(totalVertices);
  const gridZ: Float64Array = new Float64Array(totalVertices);
  const points: Float64Array = new Float64Array(totalVertices * 3);
  let count: number = 0;

  const pointsOf: Uint32Array[] = new Array<Uint32Array>(pieces.length);
  for (let p: number = 0; p < pieces.length; ++p) {
    const positions: ArrayLike<number> = coordinates[p]!;
    const vCount: number = positions.length / 3;
    const own: Uint32Array = new Uint32Array(vCount);
    for (let i: number = 0; i < vCount; ++i) {
      const x: number = positions[3 * i]!;
      const y: number = positions[3 * i + 1]!;
      const z: number = positions[3 * i + 2]!;
      const gx: number = Math.round(x / WELD);
      const gy: number = Math.round(y / WELD);
      const gz: number = Math.round(z / WELD);
      const slot: number =
        (Math.imul(gx | 0, 73856093) ^
          Math.imul(gy | 0, 19349663) ^
          Math.imul(gz | 0, 83492791)) &
        mask;
      let point: number = -1;
      for (
        let probe: number = buckets[slot]!;
        probe !== -1;
        probe = nextWeld[probe]!
      ) {
        if (
          gridX[probe] === gx &&
          gridY[probe] === gy &&
          gridZ[probe] === gz
        ) {
          point = probe;
          break;
        }
      }
      if (point === -1) {
        point = count++;
        gridX[point] = gx;
        gridY[point] = gy;
        gridZ[point] = gz;
        points[3 * point] = x;
        points[3 * point + 1] = y;
        points[3 * point + 2] = z;
        nextWeld[point] = buckets[slot]!;
        buckets[slot] = point;
      }
      own[i] = point;
    }
    pointsOf[p] = own;
  }

  const start: Float32Array = new Float32Array(3 * count);
  // Each triangle contributes three directed edges in winding order.
  const edges: Uint32Array = new Uint32Array(2 * totalCorners);
  let cursor: number = 0;
  for (let index: number = 0; index < pieces.length; ++index) {
    const piece: ISmoothCartoonNormalsPiece = pieces[index]!;
    const own: Uint32Array = pointsOf[index]!;
    const normals: ArrayLike<number> = piece.normals;
    for (let i: number = 0; i < own.length; ++i) {
      const dst: number = 3 * own[i]!;
      const src: number = 3 * i;
      start[dst] = start[dst]! + normals[src]!;
      start[dst + 1] = start[dst + 1]! + normals[src + 1]!;
      start[dst + 2] = start[dst + 2]! + normals[src + 2]!;
    }
    const indices: ArrayLike<number> | null = triangles[index] ?? null;
    const corners: number = indices === null ? own.length : indices.length;
    for (let i: number = 0; i < corners; i += 3) {
      const p0: number = own[indices === null ? i : indices[i]!]!;
      const p1: number = own[indices === null ? i + 1 : indices[i + 1]!]!;
      const p2: number = own[indices === null ? i + 2 : indices[i + 2]!]!;
      edges[cursor++] = p0;
      edges[cursor++] = p1;
      edges[cursor++] = p1;
      edges[cursor++] = p2;
      edges[cursor++] = p2;
      edges[cursor++] = p0;
    }
  }
  normalize(start);

  const degree: Float32Array = new Float32Array(count);
  const square: Float32Array = new Float32Array(count);
  for (let e: number = 0; e < edges.length; e += 2) {
    const a: number = edges[e]!;
    const b: number = edges[e + 1]!;
    const dx: number = points[3 * a]! - points[3 * b]!;
    const dy: number = points[3 * a + 1]! - points[3 * b + 1]!;
    const dz: number = points[3 * a + 2]! - points[3 * b + 2]!;
    const length: number = dx * dx + dy * dy + dz * dz;
    degree[a] = degree[a]! + 1;
    degree[b] = degree[b]! + 1;
    square[a] = square[a]! + length;
    square[b] = square[b]! + length;
  }
  // A point without an edge of any length has no neighbourhood and keeps its rate of zero.
  const rates: Float32Array = new Float32Array(count);
  const maxRate: number = (MOST * MOST + MOST) / 4;
  let highest: number = 0;
  let clampedVertices: number = 0;
  let minAchieved: number = radius;
  for (let v: number = 0; v < count; ++v) {
    if (square[v] === 0) continue;
    const raw: number =
      (2 * radius * radius * degree[v]!) / (square[v]! * STEPS);
    let r: number;
    if (raw > maxRate) {
      r = maxRate;
      ++clampedVertices;
      const achievedHere: number = Math.sqrt(
        (maxRate * STEPS * square[v]!) / (2 * degree[v]!),
      );
      if (achievedHere < minAchieved) minAchieved = achievedHere;
    } else {
      r = raw;
    }
    rates[v] = r;
    if (r > highest) highest = r;
  }
  if (clampedVertices > 0 && onTruncated !== undefined) {
    onTruncated({
      requested: radius,
      achieved: minAchieved,
      clampedVertices,
      totalVertices: count,
    });
  }
  const stages: number = Math.min(
    MOST,
    Math.ceil((Math.sqrt(1 + 16 * highest) - 1) / 2),
  );

  let now: Float32Array = start;
  if (stages > 0) {
    const len: number = 3 * count;
    let spareA: Float32Array = new Float32Array(len);
    let spareB: Float32Array = new Float32Array(len);
    const sums: Float32Array = new Float32Array(len);
    const baseShare: number = 2 / (stages * stages + stages);
    for (let step: number = 0; step < STEPS; ++step) {
      let before: Float32Array = now;
      now = spareA;
      now.set(before);
      flow(now, before, baseShare, sums);
      let next: Float32Array = spareB;
      for (let j: number = 2; j <= stages; ++j) {
        const share: number = (2 * j - 1) / j;
        const oneMinusShare: number = 1 - share;
        for (let at: number = 0; at < len; ++at)
          next[at] = share * now[at]! + oneMinusShare * before[at]!;
        flow(next, now, share * baseShare, sums);
        const recycled: Float32Array = before;
        before = now;
        now = next;
        next = recycled;
      }
      spareA = before;
      spareB = next;
    }
  }
  normalize(now);
  return pointsOf.map((own: Uint32Array): Float32Array => {
    const out: Float32Array = new Float32Array(3 * own.length);
    for (let i: number = 0; i < own.length; ++i) {
      const src: number = 3 * own[i]!;
      const dst: number = 3 * i;
      out[dst] = now[src]!;
      out[dst + 1] = now[src + 1]!;
      out[dst + 2] = now[src + 2]!;
    }
    return out;
  });

  /** Add a share of the flow that `from` has at each point using the reusable `sums` buffer. */
  function flow(
    to: Float32Array,
    from: Float32Array,
    share: number,
    sums: Float32Array,
  ): void {
    sums.fill(0);
    for (let e: number = 0; e < edges.length; e += 2) {
      const a: number = 3 * edges[e]!;
      const b: number = 3 * edges[e + 1]!;
      sums[a] = sums[a]! + from[b]!;
      sums[a + 1] = sums[a + 1]! + from[b + 1]!;
      sums[a + 2] = sums[a + 2]! + from[b + 2]!;
      sums[b] = sums[b]! + from[a]!;
      sums[b + 1] = sums[b + 1]! + from[a + 1]!;
      sums[b + 2] = sums[b + 2]! + from[a + 2]!;
    }
    for (let v: number = 0; v < count; ++v) {
      const r: number = rates[v]!;
      if (r === 0) continue;
      const factor: number = share * r;
      const deg: number = degree[v]!;
      const at: number = 3 * v;
      to[at] = to[at]! + factor * (sums[at]! / deg - from[at]!);
      to[at + 1] =
        to[at + 1]! + factor * (sums[at + 1]! / deg - from[at + 1]!);
      to[at + 2] =
        to[at + 2]! + factor * (sums[at + 2]! / deg - from[at + 2]!);
    }
  }
}

/** Distance under which two corners are one point, metres. */
const WELD: number = 1e-5;

/** Super steps of the flow. */
const STEPS: number = 4;

/**
 * Most stages of a super step. An odd number damps the shortest waves, as its
 * source advises.
 */
const MOST: number = 19;

function normalize(vectors: Float32Array): void {
  for (let i: number = 0; i < vectors.length; i += 3) {
    const length: number = AutoMovieGeometryMath.hypot(
      vectors[i]!,
      vectors[i + 1]!,
      vectors[i + 2]!,
    );
    if (length === 0) continue;
    vectors[i]! /= length;
    vectors[i + 1]! /= length;
    vectors[i + 2]! /= length;
  }
}
