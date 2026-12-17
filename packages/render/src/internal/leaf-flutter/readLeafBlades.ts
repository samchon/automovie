import type * as THREE from "three";

/** Each vertex's leaf: its base and tip, model metres, and the farthest vertex. */
export interface ILeafBlades {
  /** Its leaf's base, three numbers per vertex. */
  readonly base: Float32Array;

  /** Its leaf's tip, three numbers per vertex. */
  readonly tip: Float32Array;

  /** The greatest distance of a vertex from its leaf's base. */
  readonly reach: number;
}

/**
 * Find every leaf of a mesh: each connected piece of its triangles, whose
 * texture's `v` runs from 0 at the stem to 1 at the tip, as a foliage blade
 * writes it and ez-tree `dcf309bd86` (`src/lib/tree.js`) weighs its leaf's sway
 * by `uv.y`. A leaf's base is the middle of its vertices of least `v`, its tip
 * the middle of those of greatest.
 *
 * @throws {Error} If the mesh has no texture coordinates, or a leaf's `v` does
 *   not rise from its base to its tip.
 */
export function readLeafBlades(geometry: THREE.BufferGeometry): ILeafBlades {
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    geometry.getAttribute("position");
  const uv: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined =
    geometry.getAttribute("uv");
  if (uv === undefined) throw new Error("its leaves have no texture coordinates");
  const count: number = position.count;
  // Union-find over the triangles' corners.
  const root: Int32Array = new Int32Array(count).map((_, i: number): number => i);
  const find = (i: number): number => {
    while (root[i] !== i) i = root[i] = root[root[i]!]!;
    return i;
  };
  const index: THREE.BufferAttribute | null = geometry.index;
  const corners: number = index === null ? count : index.count;
  for (let i: number = 0; i + 2 < corners; i += 3) {
    const a: number = find(index === null ? i : index.getX(i));
    for (const k of [1, 2]) {
      const b: number = find(index === null ? i + k : index.getX(i + k));
      if (a !== b) root[b] = a;
    }
  }
  const pieces: Map<number, number[]> = new Map();
  for (let i: number = 0; i < count; ++i) {
    const piece: number = find(i);
    const own: number[] | undefined = pieces.get(piece);
    if (own === undefined) pieces.set(piece, [i]);
    else own.push(i);
  }
  const base: Float32Array = new Float32Array(3 * count);
  const tip: Float32Array = new Float32Array(3 * count);
  let reach: number = 0;
  for (const vertices of pieces.values()) {
    let low: number = Infinity;
    let high: number = -Infinity;
    for (const i of vertices) {
      low = Math.min(low, uv.getY(i));
      high = Math.max(high, uv.getY(i));
    }
    if (!(high > low))
      throw new Error(`a leaf of ${vertices.length} vertices has no texture v from its base to its tip`);
    const at = (v: number): [number, number, number] => {
      const sum: [number, number, number] = [0, 0, 0];
      let n: number = 0;
      for (const i of vertices)
        if (uv.getY(i) === v) {
          sum[0] += position.getX(i);
          sum[1] += position.getY(i);
          sum[2] += position.getZ(i);
          ++n;
        }
      return [sum[0] / n, sum[1] / n, sum[2] / n];
    };
    const from: [number, number, number] = at(low);
    const to: [number, number, number] = at(high);
    for (const i of vertices) {
      base.set(from, 3 * i);
      tip.set(to, 3 * i);
      reach = Math.max(
        reach,
        Math.hypot(
          position.getX(i) - from[0],
          position.getY(i) - from[1],
          position.getZ(i) - from[2],
        ),
      );
    }
  }
  return { base, tip, reach };
}
