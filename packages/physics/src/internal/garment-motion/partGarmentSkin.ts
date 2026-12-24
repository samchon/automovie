import { AutoMovieGeometryTriangleGeometryOperations as Triangles } from "@automovie/geometry";

/**
 * Metres that one part may reach into another one and still be led out of it. An
 * estimate: more than the 13 mm that a hand entered a thigh in a measured walk, and
 * about the thickness of a finger, past which the nearest face can be the far side.
 */
const DEPTH: number = 0.02;
/**
 * Share of the room that may stay missing, and the most metres of it. Both are estimates
 * that trade room for time: the last tenths of a millimetre took a standing pose all
 * repetitions. What is missing comes out of the three contact ranges that the room holds
 * besides clearances and thickness, 3 mm in all, so a pose that ends by this rule keeps at
 * least 2.5 mm of them. One that ends after `ROUNDS` can miss more.
 */
const [MISSING, MOST]: [number, number] = [1 / 8, 0.0005];
/**
 * Lead the parts of a skin apart where a cloth between them would find no room.
 *
 * A cloth caught between two parts of a body that overlap has no valid place. It
 * therefore touches a copy of the skin. Wherever a vertex is closer to another part
 * than `room`, one or both go the missing distance, the ways are smoothed over the
 * surrounding surface, and this is repeated until the room is there. The drawn body
 * stays as it is.
 *
 * Difference from the source, which names the arm and the torso: every two places that
 * face each other take part here, and none have to be farther apart than at `rest`. An
 * armpit therefore stays one, and so does the crease behind a bent knee. A cloth comes
 * between two places only when it goes in with one edge and out with another, so places
 * nearer to each other along the skin than twice the `spacing` stay as they are. A bare hand goes the whole way from a clothed thigh, a
 * share that the source leaves open, since a thigh that gave way would be drawn outside
 * the cloth that followed it. For the same reason `room` is what the cloth needs, and not
 * the 8 mm that the source leaves a shirt.
 *
 * @param rest The skin where no part lies in another one, as the garment was fitted there.
 * @param cloth The fitted cloth there. Only places that it can come between take part.
 * @param spacing Mean metres between neighbouring vertices of the cloth.
 * @param room Metres that two parts have to leave between them.
 * @returns A function that takes a pose of the skin and returns the way of each coordinate.
 * @reference Leng and Plötz, "IMUdrape" (2026), arXiv 2611.02393, sections 3.2.1, A.3 and
 *   A.4: the copy, and equation 10 with its smoothing.
 */
export function partGarmentSkin(
  indices: readonly number[],
  rest: Float64Array,
  cloth: ArrayLike<number>,
  spacing: number,
  room: number,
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

  const patches: Map<number, ReadonlySet<number>> = new Map();
  /** The vertices that are nearer to one along the skin's edges at rest than two edges of the cloth. */
  const beside = (vertex: number): ReadonlySet<number> => {
    const known: ReadonlySet<number> | undefined = patches.get(vertex);
    if (known) return known;
    const ways: Map<number, number> = new Map([[vertex, 0]]);
    for (const [v, way] of ways) for (
      let i: number = around.from[v]!;
      i < around.from[v +
      1]!;
      ++i
    ) {
      const other: number = around.others[i]!;
      const next: number = way + Math.hypot(rest[3 * v]! - rest[3 * other]!,
        rest[3 * v + 1]! - rest[3 * other + 1]!, rest[3 * v + 2]! - rest[3 * other + 2]!);
      if (next >= 2 * spacing || next >= (ways.get(other) ??
        Infinity))
        continue;
      // A shorter way is followed again.
      ways.delete(other);
      ways.set(other, next);
    }
    const patch: ReadonlySet<number> = new Set(ways.keys());
    patches.set(vertex, patch);
    return patch;
  };

  /** Metres from a face to a vertex. The weights name the closest point. */
  function gap(xyz: Float64Array, vertex: number, face: number): number {
    const p: number = 3 * vertex;
    const a: number = 3 * indices[face]!;
    const b: number = 3 * indices[face + 1]!;
    const c: number = 3 * indices[face + 2]!;
    return Math.sqrt(
      Triangles.closestPointOnTriangle(
        xyz[p]!,
        xyz[p + 1]!,
        xyz[p + 2]!,
        xyz[a]!,
        xyz[a + 1]!,
        xyz[a + 2]!,
        xyz[b]!,
        xyz[b + 1]!,
        xyz[b + 2]!,
        xyz[c]!,
        xyz[c + 1]!,
        xyz[c + 2]!,
        weights,
      ),
    );
  }
  /** Metres that a vertex is at least away from a face. */
  function apart(xyz: Float64Array, vertex: number, face: number): number {
    const p: number = 3 * vertex;
    const a: number = 3 * indices[face]!;
    let away: number = 0;
    let long: number = 0;
    for (let k: number = 0; k < 3; ++k)
      away += (xyz[p +
      k]! -
      xyz[a +
      k]!) ** 2;
    for (let i: number = 1; i < 3; ++i) {
      const b: number = 3 * indices[face + i]!;
      long =
        Math.max(long, (xyz[b]! - xyz[a]!) ** 2 + (xyz[b + 1]! - xyz[a + 1]!) ** 2 + (xyz[b + 2]! - xyz[a + 2]!) ** 2);
    }
    return Math.sqrt(away) - Math.sqrt(long);
  }
  /** Metres from the point of the weights to a vertex along the skin's normal there. */
  function along(
    xyz: Float64Array,
    normals: Float64Array,
    vertex: number,
    face: number,
  ): number {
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
    const pairs: readonly (readonly [vertex: number, faces: number[]])[] = face(
      indices,
      xyz,
      normals,
      covered,
      beside,
    );
    const push: Float64Array = new Float64Array(size);
    const share: Float64Array = new Float64Array(count);
    const near: Int32Array = surround(pairs, indices, around);
    const spare: Float64Array = new Float64Array(size);
    for (let round: number = 0; pairs.length && round < ROUNDS; ++round) {
      push.fill(0);
      share.fill(0);
      let missing: boolean = false;
      for (const [vertex, faces] of pairs) {
        // A place farther away than this neither lacks room nor may be led out.
        let nearest: number = DEPTH;
        let lack: number = 0;
        let wide: number = 0;
        let at: number = -1;
        for (const one of faces) {
          if (apart(xyz, vertex, one) >= nearest) continue;
          const distance: number = gap(xyz, vertex, one);
          if (distance >= nearest) continue;
          const height: number = along(xyz, normals, vertex, one);
          if (Math.abs(height) < STRAIGHT * distance) continue;
          const now: number = height < 0 ? -distance : distance;
          const first: number = measureRest(vertex, one);
          // The far side of a thin part lies behind its own face, and stays there.
          if (first < 0 && first > THIN * now) continue;
          nearest = distance;
          wide = Math.min(room, Math.abs(first));
          lack = wide - now;
          at = one;
        }
        if (lack <= 0) continue;
        if (lack > Math.min(MISSING * wide, MOST)) missing = true;
        gap(xyz, vertex, at);
        let square: number = 0;
        for (let i: number = 0; i < 3; ++i) square += weights[i]! ** 2;
        const own: number = covered[vertex]
          ? covered[indices[at]!]
            ? lack / 2
            : 0
          : lack;
        for (let k: number = 0; k < 3; ++k) {
          let normal: number = 0;
          for (let i: number = 0; i < 3; ++i)
            normal += weights[i]! * normals[3 * indices[at +
            i]! +
            k]!;
          push[3 * vertex + k]! += lack * own * normal;
          for (let i: number = 0; i < 3; ++i)
            push[3 * indices[at +
              i]! +
              k]! -=
              weights[i]! / square * lack * (lack -
              own) * normal;
        }
        share[vertex]! += lack;
        for (let i: number = 0; i < 3; ++i)
          share[indices[at +
          i]!]! += lack * weights[i]!;
      }
      if (!missing) break;
      for (const v of near)
        if (share[v]! > 0)
          for (let k: number = 0; k < 3; ++k)
          push[3 * v +
          k]! /= share[v]!;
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
      for (let i: number = 0; i < 3; ++i)
        way -= weights[i]! * rest[3 * indices[one +
        i]! +
        k]!;
      square += way * way;
    }
    return along(rest, restNormals, vertex, one) < 0
      ? -Math.sqrt(square)
      : Math.sqrt(square);
  }
}
/**
 * Most repetitions of one pose. An estimate from six poses of a walk: 4.3 mm of 8 mm
 * were missing at most after 36.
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

/** The vertices around each vertex, one row after another. */
interface IRings {
  readonly from: Int32Array;
  readonly others: Int32Array;
}

/** Mean the way of every one of the vertices with those of the vertices around it. */
function smooth(
  before: Float64Array,
  after: Float64Array,
  { from, others }: IRings,
  vertices: Int32Array,
): void {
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
    for (const one of faces)
      for (let i: number = 0; i < 3; ++i) found.add(indices[one + i]!);
  }
  let edge: number[] = [...found];
  for (let pass: number = 0; pass < PASSES; ++pass) {
    const next: number[] = [];
    for (const v of edge) for (let i: number = from[v]!; i < from[v +
      1]!; ++i) {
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
  for (const [v, others] of around.entries())
    from[v +
    1] =
    from[v]! + others.size;
  return {
    from,
    others: Int32Array.from(around.flatMap((others) => [...others])),
  };
}

/** Unit normals of the vertices, weighed by the faces' areas. */
function prepareNormals(
  indices: readonly number[],
  xyz: Float64Array,
): Float64Array {
  const normals: Float64Array = new Float64Array(xyz.length);
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = 3 * indices[i]!;
    const b: number = 3 * indices[i + 1]!;
    const c: number = 3 * indices[i + 2]!;
    const ux: number = xyz[b]! -
      xyz[a]!, uy: number = xyz[b +
      1]! -
      xyz[a +
      1]!, uz: number = xyz[b +
      2]! -
      xyz[a +
      2]!;
    const wx: number = xyz[c]! -
      xyz[a]!, wy: number = xyz[c +
      1]! -
      xyz[a +
      1]!, wz: number = xyz[c +
      2]! -
      xyz[a +
      2]!;
    for (const at of [a, b, c]) {
      normals[at]! += uy * wz - uz * wy;
      normals[at + 1]! += uz * wx - ux * wz;
      normals[at + 2]! += ux * wy - uy * wx;
    }
  }
  for (let i: number = 0; i < normals.length; i += 3) {
    const length: number = Math.hypot(
      normals[i]!,
      normals[i + 1]!,
      normals[i + 2]!,
    );
    if (length > 0)
      for (let k: number = 0; k < 3; ++k)
      normals[i +
      k]! /= length;
  }
  return normals;
}

/** List for each vertex the faces around it that point against it and lie beside none of it, by the index of their first corner. */
function face(
  indices: readonly number[],
  xyz: Float64Array,
  normals: Float64Array,
  covered: Uint8Array,
  beside: (vertex: number) => ReadonlySet<number>,
): [vertex: number, faces: number[]][] {
  const cell: number = 1.5 * DEPTH;
  const count: number = xyz.length / 3;
  // The first cell and the number of cells along each axis.
  const least: [number, number, number] = [Infinity, Infinity, Infinity];
  const most: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let i: number = 0; i < xyz.length; ++i) {
    const at: number = Math.floor(xyz[i]! / cell);
    if (at < least[i % 3]!) least[i % 3] = at;
    if (at > most[i % 3]!) most[i % 3] = at;
  }
  const [wide, deep]: [number, number] = [
    most[1] - least[1] + 1,
    most[2] - least[2] + 1,
  ];
  const key = (x: number, y: number, z: number): number => ((x -
    least[0]) * wide + y -
    least[1]) * deep + z -
    least[2];
  /** Where the vertices of each cell begin in `members`. */
  const from: Int32Array = new Int32Array(
    (most[0] - least[0] + 1) * wide * deep + 1,
  );
  const places: Int32Array = new Int32Array(count);
  for (let v: number = 0; v < count; ++v) {
    places[v] =
      key(Math.floor(xyz[3 * v]! / cell), Math.floor(xyz[3 * v + 1]! / cell), Math.floor(xyz[3 * v + 2]! / cell));
    ++from[places[v]! + 1]!;
  }
  for (let i: number = 1; i < from.length; ++i) from[i]! += from[i - 1]!;
  const members: Int32Array = new Int32Array(count);
  const next: Int32Array = from.slice();
  for (let v: number = 0; v < count; ++v) members[next[places[v]!]!++] = v;
  const found: Map<number, number[]> = new Map();
  const low: [number, number, number] = [0, 0, 0];
  const high: [number, number, number] = [0, 0, 0];
  const begin: [number, number, number] = [0, 0, 0];
  const end: [number, number, number] = [0, 0, 0];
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
    for (let k: number = 0; k < 3; ++k) {
      begin[k] = Math.max(least[k]!, Math.floor(low[k]! / cell));
      end[k] = Math.min(most[k]!, Math.floor(high[k]! / cell));
    }
    for (let x: number = begin[0]; x <= end[0]; ++x)
      for (let y: number = begin[1]; y <= end[1]; ++y)
        for (
          let z: number = begin[2], place: number = key(x, y, z);
          z <= end[2];
          ++z, ++place
        )
          for (let n: number = from[place]!; n < from[place + 1]!; ++n) {
            const v: number = members[n]!;
            if (!clothed && !covered[v]) continue;
            const p: number = 3 * v;
            if (nx * normals[p]! + ny * normals[p +
              1]! + nz * normals[p +
              2]! >= 0 ||
              xyz[p]! < low[0] || xyz[p]! > high[0] || xyz[p +
                1]! < low[1] || xyz[p +
                1]! > high[1] ||
              xyz[p +
                2]! < low[2] || xyz[p +
                2]! > high[2] || beside(v).has(indices[i]!)) continue;
            const list: number[] | undefined = found.get(v);
            if (list) list.push(i);
            else found.set(v, [i]);
          }
  }
  return [...found];
}
