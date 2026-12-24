import { AutoMovieGeometryPrimitiveMeshingOperations } from "@automovie/geometry";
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
 * the whole mesh, shaded there as an unsplit geometry draws when absent, so no
 * shading seam appears), every UV set, colour, relief weight, skin binding and physical
 * vertex identity. Retained morphs keep their name, driver and source channel for
 * indexed playback. A sparse morph without entries on a contact subpiece
 * consumes no texture layer there; one that moves no drawn vertex stays on the
 * first piece without entries. Leave a mesh intact when it lacks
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
  const parent: Int32Array = new Int32Array(targets.length);
  for (let t: number = 0; t < targets.length; ++t) parent[t] = t;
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
  for (let t: number = 0; t < targets.length; ++t) {
    const target: IAutoMovieMeshMorphTarget = targets[t]!;
    const vertices: readonly number[] | Uint32Array | null = target.indices ??
      null;
    const positions: ArrayLike<number> = target.positions;
    const normals: ArrayLike<number> | null = target.normals;
    if (vertices === null) {
      if (normals === null) {
        for (let k: number = 0; k < vertexCount; ++k) {
          const o: number = 3 * k;
          if (
            positions[o] !== 0 ||
            positions[o +
            1] !== 0 ||
            positions[o +
            2] !== 0
          ) {
            const existing: number = owner[k]!;
            if (existing === -1) owner[k] = t;
            else join(existing, t);
          }
        }
      } else {
        for (let k: number = 0; k < vertexCount; ++k) {
          const o: number = 3 * k;
          if (
            positions[o] !== 0 || positions[o +
              1] !== 0 || positions[o +
              2] !== 0 ||
            normals[o] !== 0 || normals[o + 1] !== 0 || normals[o + 2] !== 0
          ) {
            const existing: number = owner[k]!;
            if (existing === -1) owner[k] = t;
            else join(existing, t);
          }
        }
      }
    } else if (normals === null) {
      const count: number = vertices.length;
      for (let k: number = 0; k < count; ++k) {
        const o: number = 3 * k;
        if (
          positions[o] !== 0 ||
          positions[o +
          1] !== 0 ||
          positions[o +
          2] !== 0
        ) {
          const v: number = vertices[k]!;
          const existing: number = owner[v]!;
          if (existing === -1) owner[v] = t;
          else join(existing, t);
        }
      }
    } else {
      const count: number = vertices.length;
      for (let k: number = 0; k < count; ++k) {
        const o: number = 3 * k;
        if (
          positions[o] !== 0 || positions[o +
            1] !== 0 || positions[o +
            2] !== 0 ||
          normals[o] !== 0 || normals[o + 1] !== 0 || normals[o + 2] !== 0
        ) {
          const v: number = vertices[k]!;
          const existing: number = owner[v]!;
          if (existing === -1) owner[v] = t;
          else join(existing, t);
        }
      }
    }
  }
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
  const pieceOfTarget: Int32Array = new Int32Array(targets.length);
  for (let t: number = 0; t < targets.length; ++t) {
    const root: number = find(t);
    if (regionOfRoot[root] === -1) {
      regionOfRoot[root] = regions.length;
      regions.push([]);
    }
    const regionIndex: number = regionOfRoot[root]!;
    regions[regionIndex]!.push(t);
    pieceOfTarget[t] = 1 + regionIndex;
  }
  // Treat contact as a second support bit. It must never connect otherwise
  // disjoint regions into a single texture covering every expression.
  let activeRegions: Uint8Array | null = null;
  let hasActiveRegions: boolean = false;
  if (mesh.contact !== undefined) {
    const pairs: readonly (readonly [number, number])[] = mesh.contact.pairs;
    if (pairs.length !== 0) {
      let maxRegion: number = mesh.contact.regions.length;
      for (let i: number = 0; i < pairs.length; ++i) {
        const pair: readonly [number, number] = pairs[i]!;
        if (pair[0] + 1 > maxRegion) maxRegion = pair[0] + 1;
        if (pair[1] + 1 > maxRegion) maxRegion = pair[1] + 1;
      }
      activeRegions = new Uint8Array(maxRegion);
      for (let i: number = 0; i < pairs.length; ++i) {
        const pair: readonly [number, number] = pairs[i]!;
        if (pair[0] >= 0) {
          activeRegions[pair[0]] = 1;
          hasActiveRegions = true;
        }
        if (pair[1] >= 0) {
          activeRegions[pair[1]] = 1;
          hasActiveRegions = true;
        }
      }
    }
  }
  const offset: number = regions.length + 1;
  const pieceCount: number = hasActiveRegions ? 2 * offset : offset;
  const pieceOfTriangle: Int32Array = new Int32Array(triangleCount);
  const start: Int32Array = new Int32Array(pieceCount + 1);
  const vertexRegions: ArrayLike<number> | undefined =
    mesh.contact?.vertexRegions;
  for (let f: number = 0; f < triangleCount; ++f) {
    const f3: number = 3 * f;
    const i0: number = indices[f3]!;
    const i1: number = indices[f3 + 1]!;
    const i2: number = indices[f3 + 2]!;
    let piece: number = 0;
    const t0: number = owner[i0]!;
    if (t0 !== -1) piece = pieceOfTarget[t0]!;
    else {
      const t1: number = owner[i1]!;
      if (t1 !== -1) piece = pieceOfTarget[t1]!;
      else {
        const t2: number = owner[i2]!;
        if (t2 !== -1) piece = pieceOfTarget[t2]!;
      }
    }
    if (activeRegions !== null && vertexRegions !== undefined) {
      const r0: number = vertexRegions[i0]!;
      const r1: number = vertexRegions[i1]!;
      const r2: number = vertexRegions[i2]!;
      if (
        (r0 >= 0 && activeRegions[r0] === 1) ||
        (r1 >= 0 && activeRegions[r1] === 1) ||
        (r2 >= 0 && activeRegions[r2] === 1)
      )
        piece += offset;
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
    rawNormals ?? shadeWhole(rawPositions, indices);
  const typedIndices: boolean =
    indices instanceof Uint16Array || indices instanceof Uint32Array;
  const local: Int32Array = new Int32Array(vertexCount).fill(-1);
  const keptWorkspace: Int32Array = new Int32Array(vertexCount);
  const drawnTargets: Uint8Array = new Uint8Array(targets.length);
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
        drawnTargets[t] = 1;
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
  keepUndrawnTargets(pieces[0]!, targets, drawnTargets);
  return pieces;
}

/**
 * Keep the targets that move no drawn vertex on one piece, without entries, so
 * their weights can be read and set, and an edit can give them vertices.
 */
function keepUndrawnTargets(
  piece: IMorphRegion,
  targets: readonly IAutoMovieMeshMorphTarget[],
  drawn: Uint8Array,
): void {
  const all: [number, IAutoMovieMeshMorphTarget][] = (piece.targets ?? []).map(
    (
      target: IAutoMovieMeshMorphTarget,
      i: number,
    ): [number, IAutoMovieMeshMorphTarget] => [
      piece.sourceTargets?.[i] ?? i,
      target,
    ],
  );
  const known: number = all.length;
  for (let t: number = 0; t < targets.length; ++t)
    if (drawn[t] === 0)
      all.push([
        t,
        { ...targets[t]!, indices: [], positions: [], normals: null },
      ]);
  if (all.length === known) return;
  all.sort(([a], [b]): number => a - b);
  piece.targets = all.map(([, target]): IAutoMovieMeshMorphTarget => target);
  piece.sourceTargets = all.map(([t]): number => t);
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
  if (mesh.moreUvs !== undefined)
    draft.moreUvs =
      mesh.moreUvs.map((set: ArrayLike<number>): number[] => gather(set, kept, 2));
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
  const count: number = kept.length;
  const out: Float32Array = new Float32Array(count * size);
  if (size === 3) {
    for (let i: number = 0; i < count; ++i) {
      const src: number = kept[i]! * 3;
      const dst: number = i * 3;
      out[dst] = source[src]!;
      out[dst + 1] = source[src + 1]!;
      out[dst + 2] = source[src + 2]!;
    }
  } else if (size === 4) {
    for (let i: number = 0; i < count; ++i) {
      const src: number = kept[i]! * 4;
      const dst: number = i * 4;
      out[dst] = source[src]!;
      out[dst + 1] = source[src + 1]!;
      out[dst + 2] = source[src + 2]!;
      out[dst + 3] = source[src + 3]!;
    }
  } else if (size === 2) {
    for (let i: number = 0; i < count; ++i) {
      const src: number = kept[i]! * 2;
      const dst: number = i * 2;
      out[dst] = source[src]!;
      out[dst + 1] = source[src + 1]!;
    }
  } else if (size === 1) {
    for (let i: number = 0; i < count; ++i) out[i] = source[kept[i]!]!;
  } else {
    for (let i: number = 0; i < count; ++i) {
      const src: number = kept[i]! * size;
      const dst: number = i * size;
      for (let a: number = 0; a < size; ++a) out[dst + a] = source[src + a]!;
    }
  }
  return out;
}

function gatherUint16(
  source: ArrayLike<number>,
  kept: ArrayLike<number>,
  size: number,
): Uint16Array {
  const count: number = kept.length;
  const out: Uint16Array = new Uint16Array(count * size);
  if (size === 4) {
    for (let i: number = 0; i < count; ++i) {
      const src: number = kept[i]! * 4;
      const dst: number = i * 4;
      out[dst] = source[src]!;
      out[dst + 1] = source[src + 1]!;
      out[dst + 2] = source[src + 2]!;
      out[dst + 3] = source[src + 3]!;
    }
  } else {
    for (let i: number = 0; i < count; ++i) {
      const src: number = kept[i]! * size;
      const dst: number = i * size;
      for (let a: number = 0; a < size; ++a) out[dst + a] = source[src + a]!;
    }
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
 * Delegate whole-mesh area-weighted vertex normal shading to
 * `@automovie/geometry` (`deriveAreaWeightedNormals32`) over Float32 positions
 * so split meshes, unsplit meshes, and glTF export agree to 0 ULPs.
 */
function shadeWhole(
  positions: Float32Array | readonly number[],
  indices: Uint16Array | Uint32Array | readonly number[],
): Float32Array {
  const narrowed: Float32Array =
    positions instanceof Float32Array
      ? positions
      : Float32Array.from(positions);
  return AutoMovieGeometryPrimitiveMeshingOperations.deriveAreaWeightedNormals32(
    narrowed,
    indices,
  );
}
