import { AutoMovieGeometryPrimitiveMeshingOperations } from "@automovie/geometry";
import * as THREE from "three";

import { createContactGeometry } from "../skeletal-pose/createContactGeometry";
import { isBufferAttribute } from "../three-kinds/isBufferAttribute";
import type { IPreparedShapePart } from "./IPreparedShapePart";
import type { IPreparedShapePiece } from "./IPreparedShapePiece";
import type { IShapeAttributeUploadState } from "./IShapeAttributeUploadState";
import type { IShapeRestWriteStats } from "./IShapeRestWriteStats";
import type { IShapeRestWriteWorkspace } from "./IShapeRestWriteWorkspace";
import { readBufferAttribute } from "./readBufferAttribute";

/**
 * Rewrite one part's rest positions and normals in place for one instance
 * (#5154).
 *
 * The first rewrite detaches each piece from the template geometry it shares
 * with sibling instances, copying its mutable position and normal buffers and
 * sharing every immutable one exactly as a contact projection clone does, so
 * the disposal contract of the prepared model is undisturbed. Later rewrites
 * reuse the owned position and normal buffers.
 *
 * Positions and normals arrive in the source mesh's vertex order and scatter
 * through each piece's `automovieSourceVertices` indirection, so every copy
 * of a source vertex across morph region and contact pieces receives one
 * value. Omitted normals are shaded over the whole source mesh by Three r187
 * `BufferGeometry.computeVertexNormals`, as a fresh preparation of the same
 * positions draws them and as the export delivers them. Both buffers take
 * `DynamicDrawUsage` and a full upload: any sparse range a contact write left
 * pending is cleared because the whole buffer changed.
 *
 * @param part The part's pieces, source vertex count and triangles.
 * @param positions New rest positions in source vertex order.
 * @param normals New rest normals in source vertex order, or null to recompute.
 * @param owned The instance's owned geometries; detached clones join it.
 * @param normalScratch Optional reusable geometry that keeps the part's shading buffers across updates.
 * @param stats Optional deterministic work and upload-byte accumulator.
 * @param workspace Optional per-instance upload-state workspace enabling safe partial VBO ranges.
 * @returns The rest normals written, for the contact write base.
 */
export function writeRestShapeGeometry(
  part: IPreparedShapePart,
  positions: ArrayLike<number>,
  normals: ArrayLike<number> | null,
  owned: THREE.BufferGeometry[],
  normalScratch?: THREE.BufferGeometry,
  stats?: IShapeRestWriteStats,
  workspace?: IShapeRestWriteWorkspace,
): ArrayLike<number> {
  if (stats !== undefined && normals === null) stats.normalRecomputeParts += 1;
  const resolved: ArrayLike<number> =
    normals ?? shadeRest(positions, part.indices, part.vertices, normalScratch);
  let anyPieceChanged: boolean = false;
  for (const piece of part.pieces) {
    const newlyDetached: boolean = piece.mesh.geometry === piece.geometry;
    if (stats !== undefined && newlyDetached) stats.geometriesDetached += 1;
    const geometry: THREE.BufferGeometry = ownPieceGeometry(piece, owned);
    const position: THREE.BufferAttribute = readBufferAttribute(
      geometry,
      "position",
    );
    const posState: IShapeAttributeUploadState | undefined =
      ensureAttributeUploadState(position, workspace);
    position.setUsage(THREE.DynamicDrawUsage);
    const sourceVertices: Int32Array | undefined =
      geometry.userData.automovieSourceVertices;

    let normal: THREE.BufferAttribute;
    let normalNewlyCreated: boolean = false;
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
      normalNewlyCreated = true;
    } else normal = readBufferAttribute(geometry, "normal");
    const normState: IShapeAttributeUploadState | undefined =
      ensureAttributeUploadState(normal, workspace);
    normal.setUsage(THREE.DynamicDrawUsage);

    const posBytes: number = scatterAndMarkAttribute(
      position,
      positions,
      sourceVertices,
      newlyDetached,
      posState,
    );
    const normBytes: number = scatterAndMarkAttribute(
      normal,
      resolved,
      sourceVertices,
      newlyDetached || normalNewlyCreated,
      normState,
    );

    if (posBytes > 0 || normBytes > 0) {
      anyPieceChanged = true;
      geometry.boundingBox = null;
      geometry.boundingSphere = null;
      if (stats !== undefined) {
        stats.restPiecesWritten += 1;
        stats.restVerticesScattered += position.count;
        stats.restUploadBytes += posBytes + normBytes;
      }
    }
  }
  if (workspace !== undefined) workspace.lastChanged = anyPieceChanged;
  return resolved;
}

/** Maximum queued VBO `addUpdateRange` spans before falling back to full upload. */
const MAX_VBO_UPDATE_RANGES: number = 32;

function ensureAttributeUploadState(
  attribute: THREE.BufferAttribute,
  workspace?: IShapeRestWriteWorkspace,
): IShapeAttributeUploadState | undefined {
  if (workspace === undefined) return undefined;
  let state: IShapeAttributeUploadState | undefined =
    workspace.attributeStates.get(attribute);
  if (state === undefined) {
    state = { uploaded: false, fullPending: true };
    workspace.attributeStates.set(attribute, state);
    const tracked: IShapeAttributeUploadState = state;
    attribute.onUpload((): void => {
      if (!tracked.uploaded) attribute.clearUpdateRanges();
      tracked.uploaded = true;
      tracked.fullPending = false;
    });
  }
  return state;
}

function scatterAndMarkAttribute(
  attribute: THREE.BufferAttribute,
  source: ArrayLike<number>,
  sourceVertices: Int32Array | undefined,
  forceFullUpload: boolean,
  state: IShapeAttributeUploadState | undefined,
): number {
  const count: number = attribute.count;
  const raw: THREE.TypedArray = attribute.array;
  if (raw instanceof Float32Array && attribute.itemSize === 3) {
    const totalFloats: number = count * 3;
    if (forceFullUpload) {
      if (sourceVertices === undefined) {
        for (let i: number = 0; i < totalFloats; ++i) raw[i] = source[i]!;
      } else {
        for (let local: number = 0; local < count; ++local) {
          const v: number = sourceVertices[local]!;
          const dst: number = 3 * local;
          const src: number = 3 * v;
          raw[dst] = source[src]!;
          raw[dst + 1] = source[src + 1]!;
          raw[dst + 2] = source[src + 2]!;
        }
      }
      attribute.clearUpdateRanges();
      if (state !== undefined) state.fullPending = true;
      attribute.needsUpdate = true;
      return raw.byteLength;
    }

    let minChanged: number = totalFloats;
    let maxChanged: number = -1;
    if (sourceVertices === undefined) {
      for (let i: number = 0; i < totalFloats; ++i) {
        const next: number = Math.fround(source[i]!);
        if (raw[i] !== next) {
          raw[i] = next;
          if (i < minChanged) minChanged = i;
          if (i > maxChanged) maxChanged = i;
        }
      }
    } else {
      for (let local: number = 0; local < count; ++local) {
        const v: number = sourceVertices[local]!;
        const dst: number = 3 * local;
        const src: number = 3 * v;
        const nx: number = Math.fround(source[src]!);
        const ny: number = Math.fround(source[src + 1]!);
        const nz: number = Math.fround(source[src + 2]!);
        if (raw[dst] !== nx || raw[dst + 1] !== ny || raw[dst + 2] !== nz) {
          raw[dst] = nx;
          raw[dst + 1] = ny;
          raw[dst + 2] = nz;
          if (dst < minChanged) minChanged = dst;
          if (dst + 2 > maxChanged) maxChanged = dst + 2;
        }
      }
    }

    if (maxChanged < 0) return 0;
    const spanCount: number = maxChanged - minChanged + 1;
    const hasFullRangePending: boolean =
      attribute.updateRanges.length > 0 &&
      attribute.updateRanges[0]!.start === 0 &&
      attribute.updateRanges[0]!.count === totalFloats;
    if (
      state !== undefined &&
      state.uploaded &&
      !state.fullPending &&
      !hasFullRangePending &&
      spanCount <= totalFloats * 0.5 &&
      attribute.updateRanges.length < MAX_VBO_UPDATE_RANGES
    ) {
      attribute.addUpdateRange(minChanged, spanCount);
      attribute.needsUpdate = true;
      return spanCount * raw.BYTES_PER_ELEMENT;
    }
    attribute.clearUpdateRanges();
    if (state !== undefined) {
      // On an already-uploaded VBO, record an explicit full-length range so a
      // subsequent `prepareRenderContact.mark` before draw cannot narrow a
      // pending full rewrite down to contact vertices alone.
      if (state.uploaded) attribute.addUpdateRange(0, totalFloats);
      state.fullPending = true;
    }
    attribute.needsUpdate = true;
    return raw.byteLength;
  }

  let changed: boolean = forceFullUpload;
  for (let local: number = 0; local < count; ++local) {
    const v: number = sourceVertices?.[local] ?? local;
    const x: number = source[3 * v]!;
    const y: number = source[3 * v + 1]!;
    const z: number = source[3 * v + 2]!;
    if (
      changed ||
      attribute.getX(local) !== x ||
      attribute.getY(local) !== y ||
      attribute.getZ(local) !== z
    ) {
      changed = true;
      attribute.setXYZ(local, x, y, z);
    }
  }
  if (!changed) return 0;
  attribute.clearUpdateRanges();
  if (state !== undefined) {
    if (state.uploaded) attribute.addUpdateRange(0, raw.length);
    state.fullPending = true;
  }
  attribute.needsUpdate = true;
  return raw.byteLength;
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
 * Delegate rest-shape normal derivation to `@automovie/geometry`
 * (`deriveAreaWeightedNormals32`) over binary32-narrowed positions, keeping
 * 0-ULP parity with fresh scene preparation and glTF export while reusing
 * optional caller-owned buffers when provided.
 */
function shadeRest(
  positions: ArrayLike<number>,
  indices: ArrayLike<number> | null,
  count: number,
  scratch?: THREE.BufferGeometry,
): Float32Array {
  let narrowed: Float32Array;
  let out: Float32Array | undefined;
  if (scratch !== undefined) {
    let position:
      | THREE.BufferAttribute
      | THREE.InterleavedBufferAttribute
      | undefined = scratch.getAttribute("position");
    if (position === undefined || !isBufferAttribute(position)) {
      position = new THREE.BufferAttribute(new Float32Array(3 * count), 3);
      scratch.setAttribute("position", position);
    }
    narrowed = position.array as Float32Array;
    narrowed.set(positions);
    let normal:
      | THREE.BufferAttribute
      | THREE.InterleavedBufferAttribute
      | undefined = scratch.getAttribute("normal");
    if (normal === undefined || !isBufferAttribute(normal)) {
      normal = new THREE.BufferAttribute(new Float32Array(3 * count), 3);
      scratch.setAttribute("normal", normal);
    }
    out = normal.array as Float32Array;
  } else {
    narrowed =
      positions instanceof Float32Array
        ? positions
        : Float32Array.from(positions);
  }
  return AutoMovieGeometryPrimitiveMeshingOperations.deriveAreaWeightedNormals32(
    narrowed,
    indices,
    out,
  );
}
