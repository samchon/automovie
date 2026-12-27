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
): Float32Array[] {
  const places: Map<string, number> = new Map();
  const points: number[] = [];
  const pointsOf: Uint32Array[] = pieces.map(
    ({ positions }: ISmoothCartoonNormalsPiece): Uint32Array => {
      const own: Uint32Array = new Uint32Array(positions.length / 3);
      for (let i: number = 0; i < own.length; ++i) {
        const x: number = positions[3 * i]!;
        const y: number = positions[3 * i + 1]!;
        const z: number = positions[3 * i + 2]!;
        const key: string = `${Math.round(x / WELD)},${Math.round(y / WELD)},${Math.round(z / WELD)}`;
        let point: number | undefined = places.get(key);
        if (point === undefined) {
          point = places.size;
          places.set(key, point);
          points.push(x, y, z);
        }
        own[i] = point;
      }
      return own;
    },
  );
  const count: number = places.size;
  const start: Float32Array = new Float32Array(3 * count);
  const list: number[] = [];
  pieces.forEach((piece: ISmoothCartoonNormalsPiece, index: number): void => {
    const own: Uint32Array = pointsOf[index]!;
    for (let i: number = 0; i < own.length; ++i)
      for (let c: number = 0; c < 3; ++c)
        start[3 * own[i]! + c]! += piece.normals[3 * i + c]!;
    const corners: number = piece.indices?.length ?? own.length;
    for (let i: number = 0; i < corners; i += 3)
      for (let c: number = 0; c < 3; ++c)
        list.push(point(i + c), point(i + ((c + 1) % 3)));

    function point(corner: number): number {
      return own[piece.indices === null ? corner : piece.indices[corner]!]!;
    }
  });
  normalize(start);
  const edges: Uint32Array = Uint32Array.from(list);

  const degree: Float32Array = new Float32Array(count);
  const square: Float32Array = new Float32Array(count);
  for (let e: number = 0; e < edges.length; e += 2) {
    const a: number = edges[e]!;
    const b: number = edges[e + 1]!;
    let length: number = 0;
    for (let c: number = 0; c < 3; ++c) {
      const step: number = points[3 * a + c]! - points[3 * b + c]!;
      length += step * step;
    }
    degree[a]! += 1;
    degree[b]! += 1;
    square[a]! += length;
    square[b]! += length;
  }
  // A point without an edge of any length has no neighbourhood and keeps its rate of zero.
  const rates: Float32Array = new Float32Array(count);
  let highest: number = 0;
  for (let v: number = 0; v < count; ++v) {
    if (square[v] === 0) continue;
    rates[v] = Math.min(
      (2 * radius * radius * degree[v]!) / (square[v]! * STEPS),
      (MOST * MOST + MOST) / 4,
    );
    highest = Math.max(highest, rates[v]!);
  }
  const stages: number = Math.min(
    MOST,
    Math.ceil((Math.sqrt(1 + 16 * highest) - 1) / 2),
  );

  let now: Float32Array = start;
  for (let step: number = 0; step < STEPS && stages > 0; ++step) {
    let before: Float32Array = now;
    now = now.slice();
    flow(now, before, 2 / (stages * stages + stages));
    for (let j: number = 2; j <= stages; ++j) {
      const share: number = (2 * j - 1) / j;
      const next: Float32Array = new Float32Array(now.length);
      for (let at: number = 0; at < next.length; ++at)
        next[at] = share * now[at]! + (1 - share) * before[at]!;
      flow(next, now, (2 * share) / (stages * stages + stages));
      before = now;
      now = next;
    }
  }
  normalize(now);
  return pointsOf.map((own: Uint32Array): Float32Array => {
    const out: Float32Array = new Float32Array(3 * own.length);
    for (let i: number = 0; i < own.length; ++i)
      for (let c: number = 0; c < 3; ++c)
        out[3 * i + c] = now[3 * own[i]! + c]!;
    return out;
  });

  /** Add a share of the flow that `from` has at each point. */
  function flow(to: Float32Array, from: Float32Array, share: number): void {
    const sums: Float32Array = new Float32Array(3 * count);
    for (let e: number = 0; e < edges.length; e += 2) {
      const a: number = 3 * edges[e]!;
      const b: number = 3 * edges[e + 1]!;
      for (let c: number = 0; c < 3; ++c) {
        sums[a + c]! += from[b + c]!;
        sums[b + c]! += from[a + c]!;
      }
    }
    for (let v: number = 0; v < count; ++v) {
      if (rates[v] === 0) continue;
      for (let c: number = 0; c < 3; ++c) {
        const at: number = 3 * v + c;
        to[at]! += share * rates[v]! * (sums[at]! / degree[v]! - from[at]!);
      }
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
