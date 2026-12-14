import * as THREE from "three";

import { createContactGeometry } from "../skeletal-pose/createContactGeometry";
import { isBufferAttribute } from "../three-kinds/isBufferAttribute";
import type { IPreparedShapePart } from "./IPreparedShapePart";
import type { IPreparedShapePiece } from "./IPreparedShapePiece";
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
 * @returns The rest normals written, for the contact write base.
 */
export function writeRestShapeGeometry(
  part: IPreparedShapePart,
  positions: ArrayLike<number>,
  normals: ArrayLike<number> | null,
  owned: THREE.BufferGeometry[],
): ArrayLike<number> {
  const resolved: ArrayLike<number> =
    normals ?? areaWeightedNormals(positions, part.indices, part.vertices);
  for (const piece of part.pieces) {
    const geometry: THREE.BufferGeometry = ownPieceGeometry(piece, owned);
    const position: THREE.BufferAttribute = readBufferAttribute(
      geometry,
      "position",
    );
    position.setUsage(THREE.DynamicDrawUsage);
    const sourceVertices: Int32Array | undefined =
      geometry.userData.automovieSourceVertices;
    for (let local: number = 0; local < position.count; ++local) {
      const v: number = sourceVertices?.[local] ?? local;
      position.setXYZ(
        local,
        positions[3 * v]!,
        positions[3 * v + 1]!,
        positions[3 * v + 2]!,
      );
    }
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
    for (let local: number = 0; local < normal.count; ++local) {
      const v: number = sourceVertices?.[local] ?? local;
      normal.setXYZ(
        local,
        resolved[3 * v]!,
        resolved[3 * v + 1]!,
        resolved[3 * v + 2]!,
      );
    }
    normal.clearUpdateRanges();
    normal.needsUpdate = true;

    geometry.boundingBox = null;
    geometry.boundingSphere = null;
  }
  return resolved;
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
): Float64Array {
  const sum: Float64Array = new Float64Array(3 * count);
  const at = (f: number, k: number): number =>
    indices === null ? 3 * f + k : indices[3 * f + k]!;
  const triangles: number =
    (indices === null ? count : indices.length) / 3;
  for (let f: number = 0; f < triangles; ++f) {
    const a: number = 3 * at(f, 0);
    const b: number = 3 * at(f, 1);
    const c: number = 3 * at(f, 2);
    const x: number = positions[b]! - positions[a]!;
    const y: number = positions[b + 1]! - positions[a + 1]!;
    const z: number = positions[b + 2]! - positions[a + 2]!;
    const u: number = positions[c]! - positions[a]!;
    const v: number = positions[c + 1]! - positions[a + 1]!;
    const w: number = positions[c + 2]! - positions[a + 2]!;
    const nx: number = y * w - z * v;
    const ny: number = z * u - x * w;
    const nz: number = x * v - y * u;
    for (const corner of [a, b, c]) {
      sum[corner] = sum[corner]! + nx;
      sum[corner + 1] = sum[corner + 1]! + ny;
      sum[corner + 2] = sum[corner + 2]! + nz;
    }
  }
  for (let v: number = 0; v < sum.length; v += 3) {
    const length: number = Math.hypot(sum[v]!, sum[v + 1]!, sum[v + 2]!) || 1;
    sum[v] = sum[v]! / length;
    sum[v + 1] = sum[v + 1]! / length;
    sum[v + 2] = sum[v + 2]! / length;
  }
  return sum;
}
