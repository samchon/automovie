import * as THREE from "three";

import { createContactGeometry } from "../skeletal-pose/createContactGeometry";
import { isBufferAttribute } from "../three-kinds/isBufferAttribute";
import type { IPreparedShapePart } from "./IPreparedShapePart";
import type { IPreparedShapePiece } from "./IPreparedShapePiece";
import type { IShapeRestWriteStats } from "./IShapeRestWriteStats";
import { readBufferAttribute } from "./readBufferAttribute";

/**
 * Rewrite one part's rest positions and normals in place for one instance
 * (#5154).
 *
 * The first rewrite detaches each piece from the template geometry it shares
 * with sibling instances, copying its mutable position and normal buffers and
 * sharing every immutable one exactly as a contact projection clone does, so
 * the disposal contract of the prepared model is undisturbed. Later rewrites
 * reuse the owned buffers, so repeated slider updates allocate nothing.
 *
 * Positions and normals arrive in the source mesh's vertex order and scatter
 * through each piece's `automovieSourceVertices` indirection, so every copy
 * of a source vertex across morph region and contact pieces receives one
 * value. Omitted normals recompute area weighted over the source triangles,
 * `three.js`'s own weighting for indexed geometry; a non-indexed source reads
 * its consecutive triangles the same way, and such parts are never split, so
 * no seam can open. Both buffers take `DynamicDrawUsage` and a full upload:
 * any sparse range a contact write left pending is cleared because the whole
 * buffer changed.
 *
 * @param part The part's pieces, source vertex count and triangles.
 * @param positions New rest positions in source vertex order.
 * @param normals New rest normals in source vertex order, or null to recompute.
 * @param owned The instance's owned geometries; detached clones join it.
 * @param normalScratch Optional reusable scratch buffer of length `3 * part.vertices`.
 * @param stats Optional deterministic work and upload-byte accumulator.
 * @returns The rest normals written, for the contact write base.
 */
export function writeRestShapeGeometry(
  part: IPreparedShapePart,
  positions: ArrayLike<number>,
  normals: ArrayLike<number> | null,
  owned: THREE.BufferGeometry[],
  normalScratch?: Float64Array,
  stats?: IShapeRestWriteStats,
): ArrayLike<number> {
  if (stats !== undefined && normals === null) stats.normalRecomputeParts += 1;
  const resolved: ArrayLike<number> =
    normals ??
    areaWeightedNormals(positions, part.indices, part.vertices, normalScratch);
  for (const piece of part.pieces) {
    if (stats !== undefined && piece.mesh.geometry === piece.geometry)
      stats.geometriesDetached += 1;
    const geometry: THREE.BufferGeometry = ownPieceGeometry(piece, owned);
    const position: THREE.BufferAttribute = readBufferAttribute(
      geometry,
      "position",
    );
    position.setUsage(THREE.DynamicDrawUsage);
    const sourceVertices: Int32Array | undefined =
      geometry.userData.automovieSourceVertices;
    scatterAttribute(position, positions, sourceVertices);
    position.clearUpdateRanges();
    position.needsUpdate = true;

    let normal: THREE.BufferAttribute;
    const existing:
      | THREE.BufferAttribute
      | THREE.InterleavedBufferAttribute
      | undefined = geometry.getAttribute("normal");
    if (existing === undefined) {
      normal = new THREE.Float32BufferAttribute(
        new Float32Array(position.count * 3),
        3,
      );
      geometry.setAttribute("normal", normal);
    } else normal = readBufferAttribute(geometry, "normal");
    normal.setUsage(THREE.DynamicDrawUsage);
    scatterAttribute(normal, resolved, sourceVertices);
    normal.clearUpdateRanges();
    normal.needsUpdate = true;

    geometry.boundingBox = null;
    geometry.boundingSphere = null;
    if (stats !== undefined) {
      stats.restPiecesWritten += 1;
      stats.restVerticesScattered += position.count;
      stats.restUploadBytes +=
        position.array.byteLength + normal.array.byteLength;
    }
  }
  return resolved;
}

function scatterAttribute(
  attribute: THREE.BufferAttribute,
  source: ArrayLike<number>,
  sourceVertices: Int32Array | undefined,
): void {
  const count: number = attribute.count;
  const raw: THREE.TypedArray = attribute.array;
  if (raw instanceof Float32Array && attribute.itemSize === 3) {
    if (sourceVertices === undefined) {
      for (let i: number = 0; i < count * 3; ++i) raw[i] = source[i]!;
      return;
    }
    for (let local: number = 0; local < count; ++local) {
      const v: number = sourceVertices[local]!;
      const dst: number = 3 * local;
      const src: number = 3 * v;
      raw[dst] = source[src]!;
      raw[dst + 1] = source[src + 1]!;
      raw[dst + 2] = source[src + 2]!;
    }
    return;
  }
  for (let local: number = 0; local < count; ++local) {
    const v: number = sourceVertices?.[local] ?? local;
    attribute.setXYZ(
      local,
      source[3 * v]!,
      source[3 * v + 1]!,
      source[3 * v + 2]!,
    );
  }
}

/**
 * The instance-owned geometry of a piece, detaching it from the template on
 * first rewrite. A piece a contact projection already owns can still share
 * the template's normal buffer, which copying here keeps immutable.
 */
function ownPieceGeometry(
  piece: IPreparedShapePiece,
  owned: THREE.BufferGeometry[],
): THREE.BufferGeometry {
  const template: THREE.BufferGeometry = piece.geometry;
  let geometry: THREE.BufferGeometry = piece.mesh.geometry;
  if (geometry === template) {
    geometry = createContactGeometry(template, true);
    piece.mesh.geometry = geometry;
    owned.push(geometry);
    return geometry;
  }
  for (const name of ["position", "normal"] as const) {
    const shared:
      | THREE.BufferAttribute
      | THREE.InterleavedBufferAttribute
      | undefined = template.getAttribute(name);
    if (
      shared !== undefined &&
      isBufferAttribute(shared) &&
      geometry.getAttribute(name) === shared
    )
      geometry.setAttribute(name, shared.clone());
  }
  return geometry;
}

/**
 * Area-weighted unit normals over the source triangles of the new rest
 * positions, as `three.js` `computeVertexNormals` weights an indexed
 * geometry: unnormalized triangle cross products summed per vertex, then
 * normalized, with a degenerate sum kept at zero.
 */
function areaWeightedNormals(
  positions: ArrayLike<number>,
  indices: ArrayLike<number> | null,
  count: number,
  scratch?: Float64Array,
): Float64Array {
  const length: number = 3 * count;
  const sum: Float64Array =
    scratch !== undefined && scratch.length === length
      ? scratch
      : new Float64Array(length);
  sum.fill(0);
  const triangles: number = (indices === null ? count : indices.length) / 3;
  for (let f: number = 0; f < triangles; ++f) {
    const f3: number = 3 * f;
    const a: number = 3 * (indices === null ? f3 : indices[f3]!);
    const b: number = 3 * (indices === null ? f3 + 1 : indices[f3 + 1]!);
    const c: number = 3 * (indices === null ? f3 + 2 : indices[f3 + 2]!);
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const x: number = positions[b]! - ax;
    const y: number = positions[b + 1]! - ay;
    const z: number = positions[b + 2]! - az;
    const u: number = positions[c]! - ax;
    const v: number = positions[c + 1]! - ay;
    const w: number = positions[c + 2]! - az;
    const nx: number = y * w - z * v;
    const ny: number = z * u - x * w;
    const nz: number = x * v - y * u;
    sum[a] = sum[a]! + nx;
    sum[a + 1] = sum[a + 1]! + ny;
    sum[a + 2] = sum[a + 2]! + nz;
    sum[b] = sum[b]! + nx;
    sum[b + 1] = sum[b + 1]! + ny;
    sum[b + 2] = sum[b + 2]! + nz;
    sum[c] = sum[c]! + nx;
    sum[c + 1] = sum[c + 1]! + ny;
    sum[c + 2] = sum[c + 2]! + nz;
  }
  for (let v: number = 0; v < length; v += 3) {
    const sx: number = sum[v]!;
    const sy: number = sum[v + 1]!;
    const sz: number = sum[v + 2]!;
    const mag: number = Math.hypot(sx, sy, sz);
    if (mag > 0) {
      const inv: number = 1 / mag;
      sum[v] = sx * inv;
      sum[v + 1] = sy * inv;
      sum[v + 2] = sz * inv;
    }
  }
  return sum;
}
