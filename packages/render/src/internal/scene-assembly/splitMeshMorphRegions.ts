import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IMorphRegion } from "./IMorphRegion";
import type { IPreparedMeshBuffers } from "./IPreparedMeshBuffers";
import { attachPreparedMeshBuffers } from "./attachPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "./readPreparedMeshBuffers";

/**
 * Split an indexed mesh into one static piece and one piece per morph region,
 * so each `three.js` geometry packs only its own targets into its morph
 * texture, as a glTF mesh of several primitives carries each target on every
 * primitive and one weight per target name across them.
 *
 * A region is a connected component of the graph whose nodes are targets and
 * whose edges join two targets that move a common vertex; its support is the
 * union of their moved vertices. A triangle with a vertex in a region's
 * support goes to that region, and a triangle touching two regions joins
 * them. The other triangles form the static piece, which carries no targets.
 * Pieces come static first, then regions in the order of their first target;
 * an empty static piece is left out. Contact separates the triangles it may
 * move from the fixed triangles of every piece.
 *
 * Every piece copies each of its vertices whole: position, normal (taken from
 * the whole mesh, area weighted there when absent, so no shading seam
 * appears), UV, colour, relief weight, skin binding and physical vertex
 * identity. Retained morphs keep their name, driver and source channel for
 * indexed playback. A sparse morph without entries on a contact subpiece
 * consumes no texture layer there. Leave a mesh intact when it lacks
 * triangle indices, has neither morphs nor contact, or has one piece.
 *
 * For V vertices, F triangles, M targets of which T are dense, N sparse
 * entries and P contact pairs, the scans cost O(V + F + M + T V + N + P)
 * plus disjoint-set operations and sorting each moving piece's vertices.
 * Each region feeds at most two pieces. A dense target copies each piece's
 * kept vertices. A sparse target shares its delta arrays when fully retained
 * and copies only surviving entries otherwise. GPU expansion happens later.
 */
export function splitMeshMorphRegions(mesh: IAutoMovieMesh): IMorphRegion[] {
  const buffers: IPreparedMeshBuffers | undefined =
    readPreparedMeshBuffers(mesh);
  const rawIndices: Uint16Array | Uint32Array | readonly number[] | null =
    buffers?.indices !== undefined ? buffers.indices : mesh.indices;
  const targets: readonly IAutoMovieMeshMorphTarget[] = mesh.targets ?? [];
  if (
    rawIndices === null ||
    (targets.length === 0 && mesh.contact === undefined)
  )
    return [mesh];
  const rawPositions: Float32Array | readonly number[] =
    buffers?.positions ?? mesh.positions;
  const rawNormals: Float32Array | readonly number[] | null =
    buffers?.normals !== undefined ? buffers.normals : mesh.normals;
  const rawUvs: Float32Array | readonly number[] | null =
    buffers?.uvs !== undefined ? buffers.uvs : mesh.uvs;
  const rawColors: Float32Array | readonly number[] | undefined =
    buffers?.colors !== undefined ? buffers.colors : mesh.colors;
  const rawReliefWeights: Float32Array | readonly number[] | undefined =
    buffers?.reliefWeights !== undefined
      ? buffers.reliefWeights
      : mesh.reliefWeights;
  const indices: Uint16Array | Uint32Array | readonly number[] = rawIndices;
  const vertexCount: number = rawPositions.length / 3;
  const triangleCount: number = indices.length / 3;

  // Targets meeting at a vertex, or on a triangle, share a region.
  const parent: Int32Array = Int32Array.from(
    { length: targets.length },
    (_: unknown, t: number): number => t,
  );
  const find = (t: number): number => {
    while (parent[t] !== t) {
      parent[t] = parent[parent[t]!]!;
      t = parent[t]!;
    }
    return t;
  };
  const join = (a: number, b: number): void => {
    const ra: number = find(a);
    const rb: number = find(b);
    if (ra !== rb) parent[Math.max(ra, rb)] = Math.min(ra, rb);
  };
  const owner: Int32Array = new Int32Array(vertexCount).fill(-1);
  targets.forEach((target: IAutoMovieMeshMorphTarget, t: number): void =>
    forEachMoved(target, vertexCount, (v: number): void => {
      if (owner[v] === -1) owner[v] = t;
      else join(owner[v]!, t);
    }),
  );
  for (let f: number = 0; f < triangleCount; ++f) {
    let first: number = -1;
    for (let k: number = 0; k < 3; ++k) {
      const t: number = owner[indices[3 * f + k]!]!;
      if (t === -1) continue;
      if (first === -1) first = t;
      else join(first, t);
    }
  }

  // Piece 0 is static; region r is piece r + 1, numbered by its first target.
  const regionOfRoot: Int32Array = new Int32Array(targets.length).fill(-1);
  // Group by final representative once, as in NetworkX UnionFind.to_sets.
  // Preserve source order within each group for the render weight indices.
  // https://github.com/networkx/networkx/blob/4fa222d2fb157e1b7f8c753c9f92e5907d1ddeb4/networkx/utils/union_find.py#L66-L82
  const regions: number[][] = [];
  for (let t: number = 0; t < targets.length; ++t) {
    const root: number = find(t);
    if (regionOfRoot[root] === -1) {
      regionOfRoot[root] = regions.length;
      regions.push([]);
    }
    regions[regionOfRoot[root]!]!.push(t);
  }
  // Treat contact as a second support bit. It must never connect otherwise
  // disjoint regions into a single texture covering every expression.
  const active: Set<number> = new Set(mesh.contact?.pairs.flat());
  const offset: number = regions.length + 1;
  const pieceCount: number = active.size === 0 ? offset : 2 * offset;
  const pieceOfTriangle: Int32Array = new Int32Array(triangleCount);
  const start: Int32Array = new Int32Array(pieceCount + 1);
  for (let f: number = 0; f < triangleCount; ++f) {
    let piece: number = 0;
    for (let k: number = 0; k < 3 && piece === 0; ++k) {
      const t: number = owner[indices[3 * f + k]!]!;
      if (t !== -1) piece = 1 + regionOfRoot[find(t)]!;
    }
    if (mesh.contact !== undefined)
      for (let k: number = 0; k < 3; ++k) {
        if (!active.has(mesh.contact.vertexRegions[indices[3 * f + k]!]!))
          continue;
        piece += offset;
        break;
      }
    pieceOfTriangle[f] = piece;
    ++start[piece + 1];
  }
  let occupied: number = 0;
  for (let p: number = 0; p < pieceCount; ++p) {
    if (start[p + 1] !== 0) ++occupied;
    start[p + 1] = start[p + 1]! + start[p]!;
  }
  if (occupied <= 1) return [mesh];
  const order: Int32Array = new Int32Array(triangleCount);
  const fill: Int32Array = start.slice(0, pieceCount);
  for (let f: number = 0; f < triangleCount; ++f)
    order[fill[pieceOfTriangle[f]!]!++] = f;

  const normals: Float32Array | readonly number[] =
    rawNormals ??
    (rawPositions instanceof Float32Array
      ? areaWeightedNormalsFloat32(rawPositions, indices)
      : areaWeightedNormals(rawPositions, indices));
  const typedIndices: boolean =
    indices instanceof Uint16Array || indices instanceof Uint32Array;
  const local: Int32Array = new Int32Array(vertexCount).fill(-1);
  const keptWorkspace: Int32Array = new Int32Array(vertexCount);
  const pieces: IMorphRegion[] = [];
  for (let piece: number = 0; piece < pieceCount; ++piece) {
    if (start[piece] === start[piece + 1]) continue;
    let keptCount: number = 0;
    const triangleSpan: number = start[piece + 1]! - start[piece]!;
    for (let at: number = start[piece]!; at < start[piece + 1]!; ++at) {
      const f: number = order[at]!;
      for (let k: number = 0; k < 3; ++k) {
        const v: number = indices[3 * f + k]!;
        if (local[v] === -1) {
          local[v] = keptCount;
          keptWorkspace[keptCount++] = v;
        }
      }
    }
    const kept: Int32Array = keptWorkspace.subarray(0, keptCount);
    // Order a moving piece by source index so a sparse accessor stays
    // increasing without reordering or duplicating either delta buffer.
    if (piece % offset !== 0) {
      kept.sort((a: number, b: number): number => a - b);
      for (let i: number = 0; i < keptCount; ++i) local[kept[i]!] = i;
    }
    // Reserve 0xFFFF for WebGL2 PRIMITIVE_RESTART_FIXED_INDEX (matches Three.js arrayNeedsUint32).
    const pieceIndices: Uint16Array | Uint32Array | number[] = typedIndices
      ? keptCount <= 65535
        ? new Uint16Array(3 * triangleSpan)
        : new Uint32Array(3 * triangleSpan)
      : new Array<number>(3 * triangleSpan);
    let corner: number = 0;
    for (let at: number = start[piece]!; at < start[piece + 1]!; ++at) {
      const face: number = order[at]!;
      for (let i: number = 0; i < 3; ++i)
        pieceIndices[corner++] = local[indices[3 * face + i]!]!;
    }
    const pieceTargets: IAutoMovieMeshMorphTarget[] = [];
    const sources: number[] = [];
    if (piece % offset !== 0)
      for (const t of regions[(piece % offset) - 1]!) {
        const target: IAutoMovieMeshMorphTarget | undefined =
          restrictTarget(targets[t]!, local, kept);
        if (target === undefined) continue;
        pieceTargets.push(target);
        sources.push(t);
      }
    const region: IMorphRegion = gatherPiece(
      mesh,
      rawPositions,
      normals,
      rawUvs,
      rawColors,
      rawReliefWeights,
      kept,
      pieceIndices,
      pieceTargets,
    );
    if (sources.length > 0 && sources.length < targets.length)
      region.sourceTargets = sources;
    pieces.push(region);
    for (let i: number = 0; i < keptCount; ++i) local[kept[i]!] = -1;
  }
  return pieces;
}

function gatherPiece(
  mesh: IAutoMovieMesh,
  rawPositions: Float32Array | readonly number[],
  normals: Float32Array | readonly number[],
  rawUvs: Float32Array | readonly number[] | null,
  rawColors: Float32Array | readonly number[] | undefined,
  rawReliefWeights: Float32Array | readonly number[] | undefined,
  kept: Int32Array,
  indices: Uint16Array | Uint32Array | number[],
  targets: IAutoMovieMeshMorphTarget[],
): IMorphRegion {
  const pieceBuffers: IPreparedMeshBuffers = {};
  const skin: IAutoMovieMesh["skin"] =
    mesh.skin === null
      ? null
      : {
          ...mesh.skin,
          boneIndices:
            mesh.skin.boneIndices instanceof Uint16Array
              ? gatherUint16(
                  mesh.skin.boneIndices,
                  kept,
                  mesh.skin.influences ?? 4,
                )
              : gather(
                  mesh.skin.boneIndices,
                  kept,
                  mesh.skin.influences ?? 4,
                ),
          weights:
            mesh.skin.weights instanceof Float32Array
              ? gatherFloat32(
                  mesh.skin.weights,
                  kept,
                  mesh.skin.influences ?? 4,
                )
              : gather(mesh.skin.weights, kept, mesh.skin.influences ?? 4),
        };
  const draft: Partial<IMorphRegion> = {
    sourceVertices: kept.slice(),
    skin,
  };
  if (rawPositions instanceof Float32Array)
    pieceBuffers.positions = gatherFloat32(rawPositions, kept, 3);
  else draft.positions = gather(rawPositions, kept, 3);
  if (normals instanceof Float32Array)
    pieceBuffers.normals = gatherFloat32(normals, kept, 3);
  else draft.normals = gather(normals, kept, 3);
  if (rawUvs === null) draft.uvs = null;
  else if (rawUvs instanceof Float32Array)
    pieceBuffers.uvs = gatherFloat32(rawUvs, kept, 2);
  else draft.uvs = gather(rawUvs, kept, 2);
  if (rawColors !== undefined) {
    if (rawColors instanceof Float32Array)
      pieceBuffers.colors = gatherFloat32(rawColors, kept, 3);
    else draft.colors = gather(rawColors, kept, 3);
  }
  if (rawReliefWeights !== undefined) {
    if (rawReliefWeights instanceof Float32Array)
      pieceBuffers.reliefWeights = gatherFloat32(rawReliefWeights, kept, 1);
    else draft.reliefWeights = gather(rawReliefWeights, kept, 1);
  }
  if (indices instanceof Uint16Array || indices instanceof Uint32Array)
    pieceBuffers.indices = indices;
  else draft.indices = indices;
  if (mesh.physicalVertices !== undefined) {
    const vertices: readonly (number | null)[] = mesh.physicalVertices.vertices;
    const mapped: (number | null)[] = new Array<number | null>(kept.length);
    for (let i: number = 0; i < kept.length; ++i)
      mapped[i] = vertices[kept[i]!] ?? null;
    draft.physicalVertices = {
      sources: mesh.physicalVertices.sources,
      vertices: mapped,
    };
  }
  if (targets.length !== 0) draft.targets = targets;
  const piece: IMorphRegion = draft as IMorphRegion;
  attachPreparedMeshBuffers(piece, pieceBuffers);
  return piece;
}

function forEachMoved(
  target: IAutoMovieMeshMorphTarget,
  vertexCount: number,
  visit: (v: number) => void,
): void {
  const vertices: readonly number[] | Uint32Array | null = target.indices ?? null;
  const count: number = vertices === null ? vertexCount : vertices.length;
  for (let k: number = 0; k < count; ++k) {
    let moved: boolean = false;
    for (let a: number = 0; a < 3 && !moved; ++a)
      moved =
        target.positions[3 * k + a] !== 0 ||
        (target.normals !== null && target.normals[3 * k + a] !== 0);
    if (moved) visit(vertices === null ? k : vertices[k]!);
  }
}

function restrictTarget(
  target: IAutoMovieMeshMorphTarget,
  local: Int32Array,
  kept: Int32Array,
): IAutoMovieMeshMorphTarget | undefined {
  const source: readonly number[] | Uint32Array | null = target.indices ?? null;
  if (source === null)
    return {
      ...target,
      positions: gatherMorph(target.positions, kept),
      normals:
        target.normals === null ? null : gatherMorph(target.normals, kept),
    };
  if (source instanceof Uint32Array) {
    const rawIndices: Uint32Array = new Uint32Array(source.length);
    let outCount: number = 0;
    let entries: Int32Array | undefined;
    for (let k: number = 0; k < source.length; ++k) {
      const v: number = local[source[k]!]!;
      if (v === -1) continue;
      if (k !== outCount) {
        if (entries === undefined) {
          entries = new Int32Array(source.length);
          for (let i: number = 0; i < outCount; ++i) entries[i] = i;
        }
        entries[outCount] = k;
      }
      rawIndices[outCount++] = v;
    }
    if (outCount === 0) return undefined;
    if (outCount === source.length) return { ...target, indices: rawIndices };
    const indices: Uint32Array = rawIndices.slice(0, outCount);
    if (entries === undefined) {
      const length: number = 3 * outCount;
      return {
        ...target,
        indices,
        positions: target.positions.slice(0, length),
        normals: target.normals?.slice(0, length) ?? null,
      };
    }
    const used: Int32Array = entries.subarray(0, outCount);
    return {
      ...target,
      indices,
      positions: gatherMorph(target.positions, used),
      normals:
        target.normals === null ? null : gatherMorph(target.normals, used),
    };
  }
  const indices: number[] = [];
  // Keep the identity prefix implicit until a surviving entry crosses
  // a gap. A target retained in full needs no second index list.
  let entries: number[] | undefined;
  for (let k: number = 0; k < source.length; ++k) {
    const v: number = local[source[k]!]!;
    if (v === -1) continue;
    if (k !== indices.length) {
      entries ??= Array.from(
        { length: indices.length },
        (_: unknown, i: number): number => i,
      );
      entries.push(k);
    }
    indices.push(v);
  }
  if (indices.length === 0) return undefined;
  if (indices.length === source.length) return { ...target, indices };
  if (entries === undefined) {
    const length: number = 3 * indices.length;
    return {
      ...target,
      indices,
      positions: target.positions.slice(0, length),
      normals: target.normals?.slice(0, length) ?? null,
    };
  }
  return {
    ...target,
    indices,
    positions: gatherMorph(target.positions, entries),
    normals:
      target.normals === null ? null : gatherMorph(target.normals, entries),
  };
}

function gatherMorph(
  source: number[] | Float32Array,
  kept: ArrayLike<number>,
): number[] | Float32Array {
  return source instanceof Float32Array
    ? gatherFloat32(source, kept, 3)
    : gather(source, kept, 3);
}

function gatherFloat32(
  source: ArrayLike<number>,
  kept: ArrayLike<number>,
  size: number,
): Float32Array {
  const out: Float32Array = new Float32Array(kept.length * size);
  for (let i: number = 0; i < kept.length; ++i) {
    const src: number = kept[i]! * size;
    const dst: number = i * size;
    for (let a: number = 0; a < size; ++a) out[dst + a] = source[src + a]!;
  }
  return out;
}

function gatherUint16(
  source: ArrayLike<number>,
  kept: ArrayLike<number>,
  size: number,
): Uint16Array {
  const out: Uint16Array = new Uint16Array(kept.length * size);
  for (let i: number = 0; i < kept.length; ++i) {
    const src: number = kept[i]! * size;
    const dst: number = i * size;
    for (let a: number = 0; a < size; ++a) out[dst + a] = source[src + a]!;
  }
  return out;
}

function gather(
  source: ArrayLike<number>,
  kept: ArrayLike<number>,
  size: number,
): number[] {
  const out: number[] = new Array<number>(kept.length * size);
  for (let i: number = 0; i < kept.length; ++i) {
    const src: number = kept[i]! * size;
    const dst: number = i * size;
    for (let a: number = 0; a < size; ++a) out[dst + a] = source[src + a]!;
  }
  return out;
}

/**
 * Unit vertex normals summed from unnormalized triangle normals, as `three.js`
 * `BufferGeometry.computeVertexNormals` gives an indexed geometry.
 */
function accumulateAreaWeightedNormals(
  p: ArrayLike<number>,
  indices: ArrayLike<number>,
): Float64Array {
  const sum: Float64Array = new Float64Array(p.length);
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = 3 * indices[i]!;
    const b: number = 3 * indices[i + 1]!;
    const c: number = 3 * indices[i + 2]!;
    const ex: number = p[c]! - p[b]!;
    const ey: number = p[c + 1]! - p[b + 1]!;
    const ez: number = p[c + 2]! - p[b + 2]!;
    const fx: number = p[a]! - p[b]!;
    const fy: number = p[a + 1]! - p[b + 1]!;
    const fz: number = p[a + 2]! - p[b + 2]!;
    const nx: number = ey * fz - ez * fy;
    const ny: number = ez * fx - ex * fz;
    const nz: number = ex * fy - ey * fx;
    for (const v of [a, b, c]) {
      sum[v] = sum[v]! + nx;
      sum[v + 1] = sum[v + 1]! + ny;
      sum[v + 2] = sum[v + 2]! + nz;
    }
  }
  return sum;
}

function areaWeightedNormals(
  p: ArrayLike<number>,
  indices: ArrayLike<number>,
): number[] {
  const sum: Float64Array = accumulateAreaWeightedNormals(p, indices);
  const out: number[] = new Array<number>(p.length);
  for (let v: number = 0; v < p.length; v += 3) {
    const length: number = Math.hypot(sum[v]!, sum[v + 1]!, sum[v + 2]!) || 1;
    out[v] = sum[v]! / length;
    out[v + 1] = sum[v + 1]! / length;
    out[v + 2] = sum[v + 2]! / length;
  }
  return out;
}

function areaWeightedNormalsFloat32(
  p: ArrayLike<number>,
  indices: ArrayLike<number>,
): Float32Array {
  const sum: Float64Array = accumulateAreaWeightedNormals(p, indices);
  const out: Float32Array = new Float32Array(p.length);
  for (let v: number = 0; v < p.length; v += 3) {
    const length: number = Math.hypot(sum[v]!, sum[v + 1]!, sum[v + 2]!) || 1;
    out[v] = sum[v]! / length;
    out[v + 1] = sum[v + 1]! / length;
    out[v + 2] = sum[v + 2]! / length;
  }
  return out;
}
