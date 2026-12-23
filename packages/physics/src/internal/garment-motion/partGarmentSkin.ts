import { AutoMovieGeometryTriangleGeometryOperations as Triangles } from "@automovie/geometry";

/** Metres that two parts of a body leave between them for a cloth, the source's clearance. */
const ROOM: number = 0.008;
/**
 * Metres that one part may reach into another one and still be led out of it. An
 * estimate: more than the 13 mm that a hand entered a thigh in a measured walk, and
 * about the thickness of a finger, past which the nearest face can be the far side.
 */
const DEPTH: number = 0.02;
/** Metres of the room that may stay missing. An estimate: a quarter of the 1 mm that trousers keep from the skin. */
const EXACT: number = 2.5e-4;
/**
 * Most repetitions of one pose. An estimate from six poses of a walk: 4.3 mm of the room
 * were missing at most after 36, and what is left holds a cloth with 1 mm on both sides.
 */
const ROUNDS: number = 40;
/**
 * Passes over the surface, an even number, that smooth the ways of each repetition. The
 * source names no number. An estimate: a thumb pushed at its tip got edges 3.5 times as
 * long under three weaker passes and 1.5 times as long under these.
 */
const PASSES: number = 10;
/**
 * Least cosine between the way to the nearest point of a face and the skin's normal
 * there. An estimate: past 45 degrees the face lies beside the vertex, not across from it.
 */
const STRAIGHT: number = 0.7;
/**
 * Times that a part as thin as it is now would have to be thinner than at rest. An
 * estimate: skin that bends thins far less, and a part that another one enters has a
 * place behind its face that lay centimetres away at rest.
 */
const THIN: number = 4;
/** Metres from the fitted cloth to the skin that it can meet. An estimate: more than trousers and shirts hang from the skin. */
const REACH: number = 0.05;

/**
 * Lead the parts of a skin apart where a cloth between them would find no room.
 *
 * A cloth caught between two parts of a body that overlap has no valid place. It
 * therefore touches a copy of the skin. Wherever a vertex is closer to another part
 * than `ROOM`, one or both go the missing distance, the ways are smoothed over the
 * surrounding surface, and this is repeated until the room is there. The drawn body
 * stays as it is.
 *
 * Difference from the source, which names the arm and the torso: every two places that
 * face each other take part here, and none have to be farther apart than at `rest`. An
 * armpit therefore stays one. A bare hand goes the whole way from a clothed thigh, a
 * share that the source leaves open, since a thigh that gave way would be drawn outside
 * the cloth that followed it.
 *
 * @param rest The skin where no part lies in another one, as the garment was fitted there.
 * @param cloth The fitted cloth there. Only places that it can come between take part.
 * @returns A function that takes a pose of the skin and returns the way of each coordinate.
 * @reference Leng and Plötz, "IMUdrape" (2026), arXiv 2611.02393, sections 3.2.1, A.3 and
 *   A.4: the copy, equation 10 with its smoothing, and the 8 mm.
 */
export function partGarmentSkin(
  indices: readonly number[],
  rest: Float64Array,
  cloth: ArrayLike<number>,
): (positions: Float64Array) => Float64Array {
  const size: number = rest.length;
  const count: number = size / 3;
  const around: IRings = neighbours(indices, count);
  const restNormals: Float64Array = prepareNormals(indices, rest);
  const weights: Float64Array = new Float64Array(3);
  const covered: Uint8Array = Uint8Array.from({ length: count }, (_, v) => {
    for (let i: number = 0; i < cloth.length; i += 3)
      if ((cloth[i]! - rest[3 * v]!) ** 2 + (cloth[i + 1]! - rest[3 * v + 1]!) ** 2 +
          (cloth[i + 2]! - rest[3 * v + 2]!) ** 2 < REACH * REACH) return 1;
    return 0;
  });

  /** Signed metres from a face to a vertex, negative behind it. The weights name the closest point. */
  function gap(xyz: Float64Array, normals: Float64Array, vertex: number, face: number): number {
    const p: number = 3 * vertex;
    const a: number = 3 * indices[face]!;
    const b: number = 3 * indices[face + 1]!;
    const c: number = 3 * indices[face + 2]!;
    const distance: number = Math.sqrt(Triangles.closestPointOnTriangle(
      xyz[p]!, xyz[p + 1]!, xyz[p + 2]!, xyz[a]!, xyz[a + 1]!, xyz[a + 2]!,
      xyz[b]!, xyz[b + 1]!, xyz[b + 2]!, xyz[c]!, xyz[c + 1]!, xyz[c + 2]!, weights));
    return along(xyz, normals, vertex, face) < 0 ? -distance : distance;
  }
  /** Metres from the point of the weights to a vertex along the skin's normal there. */
  function along(xyz: Float64Array, normals: Float64Array, vertex: number, face: number): number {
    let sum: number = 0;
    let square: number = 0;
    for (let k: number = 0; k < 3; ++k) {
      let way: number = xyz[3 * vertex + k]!;
      let normal: number = 0;
      for (let i: number = 0; i < 3; ++i) {
        way -= weights[i]! * xyz[3 * indices[face + i]! + k]!;
        normal += weights[i]! * normals[3 * indices[face + i]! + k]!;
      }
      sum += way * normal;
      square += normal * normal;
    }
    return sum / Math.sqrt(square);
  }

  return (positions) => {
    const ways: Float64Array = new Float64Array(size);
    const xyz: Float64Array = positions.slice();
    const normals: Float64Array = prepareNormals(indices, xyz);
    // The repetitions move no part far enough to face another one.
    const pairs: readonly (readonly [vertex: number, faces: number[]])[] = face(indices, xyz, normals, covered);
    const push: Float64Array = new Float64Array(size);
    const share: Float64Array = new Float64Array(count);
    const near: Int32Array = surround(pairs, indices, around);
    const spare: Float64Array = new Float64Array(size);
    for (let round: number = 0; pairs.length && round < ROUNDS; ++round) {
      push.fill(0);
      share.fill(0);
      let most: number = 0;
      for (const [vertex, faces] of pairs) {
        let nearest: number = Infinity;
        let lack: number = 0;
        let at: number = -1;
        for (const one of faces) {
          const now: number = gap(xyz, normals, vertex, one);
          if (Math.abs(now) >= nearest || now < -DEPTH) continue;
          if (Math.abs(along(xyz, normals, vertex, one)) < STRAIGHT * Math.abs(now)) continue;
          const first: number = measureRest(vertex, one);
          // The far side of a thin part lies behind its own face, and stays there.
          if (first < 0 && first > THIN * now) continue;
          nearest = Math.abs(now);
          lack = Math.min(ROOM, Math.abs(first)) - now;
          at = one;
        }
        if (lack <= 0) continue;
        most = Math.max(most, lack);
        gap(xyz, normals, vertex, at);
        let square: number = 0;
        for (let i: number = 0; i < 3; ++i) square += weights[i]! ** 2;
        const own: number = covered[vertex] ? covered[indices[at]!] ? lack / 2 : 0 : lack;
        for (let k: number = 0; k < 3; ++k) {
          let normal: number = 0;
          for (let i: number = 0; i < 3; ++i) normal += weights[i]! * normals[3 * indices[at + i]! + k]!;
          push[3 * vertex + k]! += lack * own * normal;
          for (let i: number = 0; i < 3; ++i)
            push[3 * indices[at + i]! + k]! -= weights[i]! / square * lack * (lack - own) * normal;
        }
        share[vertex]! += lack;
        for (let i: number = 0; i < 3; ++i) share[indices[at + i]!]! += lack * weights[i]!;
      }
      if (most <= EXACT) break;
      for (const v of near)
        if (share[v]! > 0) for (let k: number = 0; k < 3; ++k) push[3 * v + k]! /= share[v]!;
      for (let pass: number = 0; pass < PASSES; pass += 2) {
        smooth(push, spare, around, near);
        smooth(spare, push, around, near);
      }
      for (const v of near) for (let i: number = 3 * v; i < 3 * v + 3; ++i) {
        ways[i]! += push[i]!;
        xyz[i] = positions[i]! + ways[i]!;
      }
    }
    return ways;
  };

  /** Signed metres between a vertex and the point of the weights at rest. */
  function measureRest(vertex: number, one: number): number {
    let square: number = 0;
    for (let k: number = 0; k < 3; ++k) {
      let way: number = rest[3 * vertex + k]!;
      for (let i: number = 0; i < 3; ++i) way -= weights[i]! * rest[3 * indices[one + i]! + k]!;
      square += way * way;
    }
    return along(rest, restNormals, vertex, one) < 0 ? -Math.sqrt(square) : Math.sqrt(square);
  }
}

/** The vertices around each vertex, one row after another. */
interface IRings {
  readonly from: Int32Array;
  readonly others: Int32Array;
}

/** Mean the way of every one of the vertices with those of the vertices around it. */
function smooth(before: Float64Array, after: Float64Array, { from, others }: IRings, vertices: Int32Array): void {
  for (let n: number = 0; n < vertices.length; ++n) {
    const v: number = vertices[n]!;
    let x: number = before[3 * v]!;
    let y: number = before[3 * v + 1]!;
    let z: number = before[3 * v + 2]!;
    const end: number = from[v + 1]!;
    for (let i: number = from[v]!; i < end; ++i) {
      const at: number = 3 * others[i]!;
      x += before[at]!;
      y += before[at + 1]!;
      z += before[at + 2]!;
    }
    const share: number = 1 / (1 + end - from[v]!);
    after[3 * v] = share * x;
    after[3 * v + 1] = share * y;
    after[3 * v + 2] = share * z;
  }
}

/** List the vertices that the ways of facing places reach by smoothing. */
function surround(
  pairs: readonly (readonly [vertex: number, faces: readonly number[]])[],
  indices: readonly number[],
  { from, others }: IRings,
): Int32Array {
  const found: Set<number> = new Set();
  for (const [vertex, faces] of pairs) {
    found.add(vertex);
    for (const one of faces) for (let i: number = 0; i < 3; ++i) found.add(indices[one + i]!);
  }
  let edge: number[] = [...found];
  for (let pass: number = 0; pass < PASSES; ++pass) {
    const next: number[] = [];
    for (const v of edge) for (let i: number = from[v]!; i < from[v + 1]!; ++i) {
      const other: number = others[i]!;
      if (found.has(other)) continue;
      found.add(other);
      next.push(other);
    }
    edge = next;
  }
  return Int32Array.from(found);
}

function neighbours(indices: readonly number[], count: number): IRings {
  const around: Set<number>[] = Array.from({ length: count }, () => new Set());
  for (let i: number = 0; i < indices.length; ++i) {
    const a: number = indices[i]!;
    const b: number = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    around[a]!.add(b);
    around[b]!.add(a);
  }
  const from: Int32Array = new Int32Array(count + 1);
  for (const [v, others] of around.entries()) from[v + 1] = from[v]! + others.size;
  return { from, others: Int32Array.from(around.flatMap((others) => [...others])) };
}

/** Unit normals of the vertices, weighed by the faces' areas. */
function prepareNormals(indices: readonly number[], xyz: Float64Array): Float64Array {
  const normals: Float64Array = new Float64Array(xyz.length);
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = 3 * indices[i]!;
    const b: number = 3 * indices[i + 1]!;
    const c: number = 3 * indices[i + 2]!;
    const ux: number = xyz[b]! - xyz[a]!, uy: number = xyz[b + 1]! - xyz[a + 1]!, uz: number = xyz[b + 2]! - xyz[a + 2]!;
    const wx: number = xyz[c]! - xyz[a]!, wy: number = xyz[c + 1]! - xyz[a + 1]!, wz: number = xyz[c + 2]! - xyz[a + 2]!;
    for (const at of [a, b, c]) {
      normals[at]! += uy * wz - uz * wy;
      normals[at + 1]! += uz * wx - ux * wz;
      normals[at + 2]! += ux * wy - uy * wx;
    }
  }
  for (let i: number = 0; i < normals.length; i += 3) {
    const length: number = Math.hypot(normals[i]!, normals[i + 1]!, normals[i + 2]!);
    if (length > 0) for (let k: number = 0; k < 3; ++k) normals[i + k]! /= length;
  }
  return normals;
}

/** List for each vertex the faces around it that point against it, by the index of their first corner. */
function face(
  indices: readonly number[],
  xyz: Float64Array,
  normals: Float64Array,
  covered: Uint8Array,
): [vertex: number, faces: number[]][] {
  const cell: number = 1.5 * DEPTH;
  const cells: Map<number, number[]> = new Map();
  const key = (x: number, y: number, z: number): number => (x + 65536) * 17179869184 + (y + 65536) * 131072 + z + 65536;
  for (let v: number = 0; v < xyz.length / 3; ++v) {
    const place: number = key(Math.floor(xyz[3 * v]! / cell), Math.floor(xyz[3 * v + 1]! / cell), Math.floor(xyz[3 * v + 2]! / cell));
    const list: number[] | undefined = cells.get(place);
    if (list) list.push(v);
    else cells.set(place, [v]);
  }
  const found: Map<number, number[]> = new Map();
  const low: [number, number, number] = [0, 0, 0];
  const high: [number, number, number] = [0, 0, 0];
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = 3 * indices[i]!;
    const b: number = 3 * indices[i + 1]!;
    const c: number = 3 * indices[i + 2]!;
    for (let k: number = 0; k < 3; ++k) {
      low[k] = Math.min(xyz[a + k]!, xyz[b + k]!, xyz[c + k]!) - DEPTH;
      high[k] = Math.max(xyz[a + k]!, xyz[b + k]!, xyz[c + k]!) + DEPTH;
    }
    const clothed: boolean = !!covered[indices[i]!];
    const nx: number = normals[a]! + normals[b]! + normals[c]!;
    const ny: number = normals[a + 1]! + normals[b + 1]! + normals[c + 1]!;
    const nz: number = normals[a + 2]! + normals[b + 2]! + normals[c + 2]!;
    for (let x: number = Math.floor(low[0] / cell); x <= Math.floor(high[0] / cell); ++x)
      for (let y: number = Math.floor(low[1] / cell); y <= Math.floor(high[1] / cell); ++y)
        for (let z: number = Math.floor(low[2] / cell); z <= Math.floor(high[2] / cell); ++z)
          for (const v of cells.get(key(x, y, z)) ?? []) {
            if (!clothed && !covered[v]) continue;
            const p: number = 3 * v;
            if (nx * normals[p]! + ny * normals[p + 1]! + nz * normals[p + 2]! >= 0 ||
              xyz[p]! < low[0] || xyz[p]! > high[0] || xyz[p + 1]! < low[1] || xyz[p + 1]! > high[1] ||
              xyz[p + 2]! < low[2] || xyz[p + 2]! > high[2]) continue;
            const list: number[] | undefined = found.get(v);
            if (list) list.push(i);
            else found.set(v, [i]);
          }
  }
  return [...found];
}
