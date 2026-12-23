import type { ISmoothCartoonNormalsPiece } from "./ISmoothCartoonNormalsPiece";

/**
 * Average the normals of a surface over a length, joined across its pieces.
 *
 * Corners at one place, within ten micrometres, are one point, so neither a
 * texture seam nor the joint of two pieces shows. Heat flows along the edges in
 * `ROUNDS` explicit steps. A step in which a point takes the share `s` of its
 * neighbours' mean spreads by `s e² / 2` along each direction of the surface,
 * where `e²` is the mean squared length of its edges. The share that reaches the
 * variance `radius²` therefore follows the mesh, and a finer mesh gives the same
 * result until the share meets its stable limit.
 *
 * @reference Barla, Thollot and Markosian 2006, X-Toon: An extended toon shader, NPAR 127-132: toon shading takes the normals of an abstracted shape in place of the true ones; https://doi.org/10.1145/1124728.1124749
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
  const normals: Float32Array = new Float32Array(3 * count);
  const edges: number[] = [];
  pieces.forEach((piece: ISmoothCartoonNormalsPiece, index: number): void => {
    const own: Uint32Array = pointsOf[index]!;
    for (let i: number = 0; i < own.length; ++i)
      for (let c: number = 0; c < 3; ++c)
        normals[3 * own[i]! + c]! += piece.normals[3 * i + c]!;
    const corners: number = piece.indices?.length ?? own.length;
    for (let i: number = 0; i < corners; i += 3)
      for (let c: number = 0; c < 3; ++c)
        edges.push(point(i + c), point(i + ((c + 1) % 3)));

    function point(corner: number): number {
      return own[piece.indices === null ? corner : piece.indices[corner]!]!;
    }
  });
  normalize(normals);

  const degree: Float32Array = new Float32Array(count);
  const square: Float32Array = new Float32Array(count);
  for (let e: number = 0; e < edges.length; e += 2) {
    const a: number = edges[e]!;
    const b: number = edges[e + 1]!;
    let length: number = 0;
    for (let c: number = 0; c < 3; ++c)
      length += (points[3 * a + c]! - points[3 * b + c]!) ** 2;
    degree[a]! += 1;
    degree[b]! += 1;
    square[a]! += length;
    square[b]! += length;
  }
  const sums: Float32Array = new Float32Array(3 * count);
  for (let round: number = 0; round < ROUNDS; ++round) {
    sums.fill(0);
    for (let e: number = 0; e < edges.length; e += 2) {
      const a: number = 3 * edges[e]!;
      const b: number = 3 * edges[e + 1]!;
      for (let c: number = 0; c < 3; ++c) {
        sums[a + c]! += normals[b + c]!;
        sums[b + c]! += normals[a + c]!;
      }
    }
    for (let v: number = 0; v < count; ++v) {
      // A point without an edge of any length has no neighbourhood.
      if (square[v] === 0) continue;
      const share: number = Math.min(
        STABLE,
        (2 * radius * radius * degree[v]!) / (ROUNDS * square[v]!),
      );
      for (let c: number = 0; c < 3; ++c) {
        const at: number = 3 * v + c;
        normals[at]! += share * (sums[at]! / degree[v]! - normals[at]!);
      }
    }
    normalize(normals);
  }
  return pointsOf.map((own: Uint32Array): Float32Array => {
    const out: Float32Array = new Float32Array(3 * own.length);
    for (let i: number = 0; i < own.length; ++i)
      for (let c: number = 0; c < 3; ++c)
        out[3 * i + c] = normals[3 * own[i]! + c]!;
    return out;
  });
}

/** Distance under which two corners are one point, metres. */
const WELD: number = 1e-5;

/** Explicit steps of the heat flow. */
const ROUNDS: number = 24;

/** Largest share of its neighbours a point takes in one step without swinging. */
const STABLE: number = 0.9;

function normalize(vectors: Float32Array): void {
  for (let i: number = 0; i < vectors.length; i += 3) {
    const length: number = Math.hypot(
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
