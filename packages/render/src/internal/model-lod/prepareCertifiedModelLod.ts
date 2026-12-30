import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshReduction,
} from "@automovie/geometry";
import * as THREE from "three";

import type { ICertifiedModelLod } from "./ICertifiedModelLod";

const SUPPORTED_ATTRIBUTES: ReadonlySet<string> = new Set([
  "position",
  "normal",
  "uv",
  "color",
]);
const COLOR_ATTRIBUTE_TOLERANCE: number = 1 / 255;
const UV_ATTRIBUTE_TOLERANCE: number = 1e-3;
const RAD_TO_DEG: number = 180 / Math.PI;

/**
 * Prepare a camera-independent certified model LOD set using Geometry `#8133`
 * (`AutoMovieGeometryMeshReduction.prepare`) (#8763).
 *
 * - Refuses grouped/partial-drawRange geometries, morph geometries, geometries
 *   with uncopied attributes (e.g. skinning/tangents/extra UVs) and
 *   unprofitable single-use sources (`expectedUses < minUses`, default 2) with
 *   zero generated geometry and zero retained bytes.
 * - Verifies `authored.geometry` buffers match `authored.reduced` and rejects
 *   any mismatched or translated unrelated buffer.
 * - Preserves exact attribute TypedArray constructors and `normalized` flags
 *   (e.g. `Uint8Array` normalized color stays `Uint8Array` normalized).
 * - Verifies per-vertex `color`, `uv` and `normal` interpolation across every
 *   removed vertex before admitting a reduced tier.
 * - Releases all generated buffer references from `tiers` on `dispose()`.
 */
export function prepareCertifiedModelLod(
  props: ICertifiedModelLod.IPrepareProps,
): ICertifiedModelLod {
  const sourceGeometry: THREE.BufferGeometry = props.geometry;
  const posAttr = sourceGeometry.getAttribute("position");
  const indexAttr: THREE.BufferAttribute | null = sourceGeometry.getIndex();
  const sourceTriangles: number =
    indexAttr !== null
      ? Math.floor(indexAttr.count / 3)
      : posAttr !== undefined
        ? Math.floor(posAttr.count / 3)
        : 0;

  const tiers: ICertifiedModelLod.ITier[] = [
    {
      tierIndex: 0,
      geometry: sourceGeometry,
      triangles: sourceTriangles,
      certificate: null,
      bytes: 0,
      authored: false,
    },
  ];
  const ownedGeometries: THREE.BufferGeometry[] = [];
  const attachedMeshes: Set<THREE.Mesh> = new Set();
  let reductionAttempts: number = 0;
  let certifiedTiers: number = 0;
  let skippedUnprofitable: boolean = false;
  let retainedBytes: number = 0;
  let peakBytes: number = 0;

  if (
    posAttr instanceof THREE.BufferAttribute &&
    indexAttr !== null &&
    posAttr.itemSize === 3 &&
    sourceTriangles > 0 &&
    isSupportedSourceGeometry(sourceGeometry, indexAttr.count)
  ) {
    // Geometry certifies the coordinates read by the draw, including normalized
    // integer positions. Compacting a tier copies the original storage unchanged.
    const positions: ArrayLike<number> = posAttr.normalized
      ? Array.from({ length: posAttr.count * 3 }, (_, i: number): number =>
          readComponent(posAttr, Math.floor(i / 3), i % 3),
        )
      : posAttr.array;
    const indices: ArrayLike<number> = indexAttr.array;
    // A caller may supply a single-use lock iterator. Consume it at most once,
    // and only when there is a candidate to certify or generate.
    let prepared: AutoMovieGeometryMeshReduction.IPrepared | undefined;
    function reduction(): AutoMovieGeometryMeshReduction.IPrepared {
      return prepared ??= AutoMovieGeometryMeshReduction.prepare({
        positions,
        indices,
        expectedUses: props.expectedUses ?? 1,
        minUses: props.minUses ?? 2,
        ...(props.lockedVertices === undefined
          ? {}
          : { lockedVertices: props.lockedVertices }),
        ...(props.faceGroups === undefined
          ? {}
          : { faceGroups: props.faceGroups }),
      });
    }

    // 1. Independently certify any authored reduced candidate tiers first,
    //    verifying that authored.geometry actually matches authored.reduced.
    for (const authored of props.authoredTiers ?? []) {
      if (
        !authoredGeometryMatchesReduced(
          sourceGeometry,
          positions,
          authored.geometry,
          authored.reduced,
        )
      )
        continue;
      const cert: AutoMovieGeometryMeshReduction.ICertificate =
        reduction().certify(authored.reduced, authored.error);
      if (!cert.certified || cert.reducedTriangleCount >= sourceTriangles) continue;
      const attrCheck = verifyRemovedVertexAttributes(
        sourceGeometry,
        positions,
        authored.reduced,
        cert.twoSidedError,
      );
      if (attrCheck.preserved) {
        const mergedCert: AutoMovieGeometryMeshReduction.ICertificate =
          attrCheck.maxNormalAngleDegrees > cert.maxNormalAngleDegrees
            ? {
                ...cert,
                maxNormalAngleDegrees: attrCheck.maxNormalAngleDegrees,
              }
            : cert;
        tiers.push({
          tierIndex: tiers.length,
          geometry: authored.geometry,
          triangles: mergedCert.reducedTriangleCount,
          certificate: mergedCert,
          bytes: 0,
          authored: true,
        });
        ++certifiedTiers;
      }
    }

    // 2. Generate camera-independent certified reduced tiers only when profitable.
    // Ignore non-positive or infinite error ceilings when deriving finite reduction tiers.
    const sortedErrors: number[] = [
      ...new Set(
        props.errors.filter((e: number): boolean => e > 0 && e < Infinity),
      ),
    ].sort((a: number, b: number): number => a - b);
    for (const error of sortedErrors) {
      ++reductionAttempts;
      const result: AutoMovieGeometryMeshReduction.ICertifiedResult =
        reduction().reduceCertified(error);
      if (result.certificate.reason === "unprofitable") {
        skippedUnprofitable = true;
        break;
      }
      if (
        result.reduced === null ||
        !result.certificate.certified ||
        result.certificate.reducedTriangleCount >= sourceTriangles
      )
        continue;
      const attrCheck = verifyRemovedVertexAttributes(
        sourceGeometry,
        positions,
        result.reduced,
        result.certificate.twoSidedError,
      );
      if (!attrCheck.preserved) continue;

      const mergedCert: AutoMovieGeometryMeshReduction.ICertificate =
        attrCheck.maxNormalAngleDegrees >
        result.certificate.maxNormalAngleDegrees
          ? {
              ...result.certificate,
              maxNormalAngleDegrees: attrCheck.maxNormalAngleDegrees,
            }
          : result.certificate;

      const reducedGeo: THREE.BufferGeometry = buildReducedGeometry(
        sourceGeometry,
        result.reduced,
      );
      const bytes: number = measureGeometryBytes(reducedGeo);
      ownedGeometries.push(reducedGeo);
      retainedBytes += bytes;
      if (retainedBytes > peakBytes) peakBytes = retainedBytes;
      tiers.push({
        tierIndex: tiers.length,
        geometry: reducedGeo,
        triangles: mergedCert.reducedTriangleCount,
        certificate: mergedCert,
        bytes,
        authored: false,
      });
      ++certifiedTiers;
    }
  }

  let disposed: boolean = false;
  const handle: ICertifiedModelLod = {
    sourceGeometry,
    sourceTriangles,
    tiers,
    reductionAttempts,
    certifiedTiers,
    skippedUnprofitable,
    get retainedBytes(): number {
      return retainedBytes;
    },
    get peakBytes(): number {
      return peakBytes;
    },
    attach(
      mesh: THREE.Mesh,
      options?: ICertifiedModelLod.IAttachOptions,
    ): void {
      if (disposed || mesh.geometry !== sourceGeometry) return;
      attachedMeshes.add(mesh);
      mesh.userData.automovieCertifiedLod = {
        lod: handle,
        ...(options === undefined ? {} : { options }),
      };
    },
    detach(mesh: THREE.Mesh): void {
      attachedMeshes.delete(mesh);
      if (mesh.userData.automovieCertifiedLod?.lod === handle)
        delete mesh.userData.automovieCertifiedLod;
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      for (const mesh of attachedMeshes) {
        if (mesh.userData.automovieCertifiedLod?.lod === handle)
          delete mesh.userData.automovieCertifiedLod;
      }
      attachedMeshes.clear();
      for (const geo of ownedGeometries) geo.dispose();
      ownedGeometries.length = 0;
      tiers.length = 1;
      retainedBytes = 0;
    },
  };
  return handle;
}

function isSupportedSourceGeometry(
  geometry: THREE.BufferGeometry,
  indexCount: number,
): boolean {
  if (geometry.groups.length > 0) return false;
  if (
    geometry.drawRange.start !== 0 ||
    geometry.drawRange.count < indexCount
  )
    return false;
  if (Object.keys(geometry.morphAttributes).length > 0) return false;
  for (const [name, attr] of Object.entries(geometry.attributes)) {
    if (!SUPPORTED_ATTRIBUTES.has(name)) return false;
    if (!(attr instanceof THREE.BufferAttribute)) return false;
    // A plain compacted BufferAttribute would interpret half-float bits as integers.
    if (attr instanceof THREE.Float16BufferAttribute) return false;
  }
  return true;
}

function authoredGeometryMatchesReduced(
  source: THREE.BufferGeometry,
  sourcePositions: ArrayLike<number>,
  authored: THREE.BufferGeometry,
  reduced: AutoMovieGeometryMeshReduction.IReduced,
): boolean {
  const authPos = authored.getAttribute("position");
  const authIdx = authored.getIndex();
  if (!(authPos instanceof THREE.BufferAttribute) || authIdx === null)
    return false;
  if (!isSupportedSourceGeometry(authored, authIdx.count)) return false;
  if (
    authPos.itemSize !== 3 ||
    authPos.count !== reduced.vertices.length ||
    authIdx.count !== reduced.indices.length
  )
    return false;
  for (let i: number = 0; i < reduced.indices.length; ++i) {
    if (authIdx.array[i] !== reduced.indices[i]) return false;
  }
  for (let i: number = 0; i < reduced.vertices.length; ++i) {
    const srcVertex: number = reduced.vertices[i]!;
    // The certificate covers the source vertices themselves. Even a sub-micron
    // translation could exceed a zero error bound or move a locked vertex.
    if (
      authPos.getX(i) !== sourcePositions[srcVertex * 3] ||
      authPos.getY(i) !== sourcePositions[srcVertex * 3 + 1] ||
      authPos.getZ(i) !== sourcePositions[srcVertex * 3 + 2]
    )
      return false;
  }
  for (const name of Object.keys(source.attributes)) {
    if (name === "position") continue;
    const srcAttr = source.getAttribute(name);
    const dstAttr = authored.getAttribute(name);
    if (
      !(srcAttr instanceof THREE.BufferAttribute) ||
      !(dstAttr instanceof THREE.BufferAttribute) ||
      srcAttr.itemSize !== dstAttr.itemSize ||
      dstAttr.count !== reduced.vertices.length
    )
      return false;
    for (let i: number = 0; i < reduced.vertices.length; ++i) {
      const sv: number = reduced.vertices[i]!;
      for (let c: number = 0; c < srcAttr.itemSize; ++c) {
        if (
          Math.abs(readComponent(dstAttr, i, c) - readComponent(srcAttr, sv, c)) >
          COLOR_ATTRIBUTE_TOLERANCE
        )
          return false;
      }
    }
  }
  return true;
}

function readComponent(
  attr: THREE.BufferAttribute,
  vertexIndex: number,
  component: number,
): number {
  if (component === 0) return attr.getX(vertexIndex);
  if (component === 1) return attr.getY(vertexIndex);
  if (component === 2) return attr.getZ(vertexIndex);
  return attr.getW(vertexIndex);
}

function buildReducedGeometry(
  source: THREE.BufferGeometry,
  reduced: AutoMovieGeometryMeshReduction.IReduced,
): THREE.BufferGeometry {
  const geo: THREE.BufferGeometry = new THREE.BufferGeometry();
  const kept: readonly number[] = reduced.vertices;
  for (const name of ["position", "normal", "uv", "color"] as const) {
    const attr = source.getAttribute(name);
    if (!(attr instanceof THREE.BufferAttribute)) continue;
    const itemSize: number = attr.itemSize;
    const TypedCtor = attr.array.constructor as new (
      length: number,
    ) => THREE.TypedArray;
    const next: THREE.TypedArray = new TypedCtor(kept.length * itemSize);
    for (let i: number = 0; i < kept.length; ++i) {
      const srcOffset: number = kept[i]! * itemSize;
      const dstOffset: number = i * itemSize;
      for (let c: number = 0; c < itemSize; ++c)
        next[dstOffset + c] = attr.array[srcOffset + c]!;
    }
    geo.setAttribute(
      name,
      new THREE.BufferAttribute(next, itemSize, attr.normalized),
    );
  }
  const indexArray: Uint16Array | Uint32Array =
    kept.length > 65_535
      ? Uint32Array.from(reduced.indices)
      : Uint16Array.from(reduced.indices);
  geo.setIndex(new THREE.BufferAttribute(indexArray, 1));
  if (geo.getAttribute("normal") === undefined) geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

function measureGeometryBytes(geometry: THREE.BufferGeometry): number {
  let bytes: number = 0;
  for (const attr of Object.values(geometry.attributes)) {
    if (attr instanceof THREE.BufferAttribute) bytes += attr.array.byteLength;
  }
  const index = geometry.getIndex();
  if (index !== null) bytes += index.array.byteLength;
  return bytes;
}

function verifyRemovedVertexAttributes(
  source: THREE.BufferGeometry,
  positions: ArrayLike<number>,
  reduced: AutoMovieGeometryMeshReduction.IReduced,
  maxGeoError: number,
): { readonly preserved: boolean; readonly maxNormalAngleDegrees: number } {
  const rawColor = source.getAttribute("color");
  const rawUv = source.getAttribute("uv");
  const rawNormal = source.getAttribute("normal");
  const colorAttr: THREE.BufferAttribute | null =
    rawColor instanceof THREE.BufferAttribute ? rawColor : null;
  const uvAttr: THREE.BufferAttribute | null =
    rawUv instanceof THREE.BufferAttribute ? rawUv : null;
  const normalAttr: THREE.BufferAttribute | null =
    rawNormal instanceof THREE.BufferAttribute ? rawNormal : null;
  if (colorAttr === null && uvAttr === null && normalAttr === null)
    return { preserved: true, maxNormalAngleDegrees: 0 };

  const keptSet: Set<number> = new Set(reduced.vertices);
  const vertexCount: number = Math.floor(positions.length / 3);
  const triCount: number = Math.floor(reduced.indices.length / 3);
  if (triCount === 0) return { preserved: false, maxNormalAngleDegrees: 180 };

  const p: THREE.Vector3 = new THREE.Vector3();
  const a: THREE.Vector3 = new THREE.Vector3();
  const b: THREE.Vector3 = new THREE.Vector3();
  const c: THREE.Vector3 = new THREE.Vector3();
  const tri: THREE.Triangle = new THREE.Triangle(a, b, c);
  const closest: THREE.Vector3 = new THREE.Vector3();
  const bary: THREE.Vector3 = new THREE.Vector3();
  const distLimit: number = Math.max(1e-6, maxGeoError) * 1.05 + 1e-5;
  const distLimitSq: number = distLimit * distLimit;
  let maxNormalAngleDegrees: number = 0;

  for (let v: number = 0; v < vertexCount; ++v) {
    if (keptSet.has(v)) continue;
    p.set(positions[v * 3]!, positions[v * 3 + 1]!, positions[v * 3 + 2]!);

    let bestDistSq: number = Infinity;
    let bestTri: number = -1;
    let bestBaryX: number = 0;
    let bestBaryY: number = 0;
    let bestBaryZ: number = 0;

    for (let t: number = 0; t < triCount; ++t) {
      const i0: number = reduced.vertices[reduced.indices[t * 3]!]!;
      const i1: number = reduced.vertices[reduced.indices[t * 3 + 1]!]!;
      const i2: number = reduced.vertices[reduced.indices[t * 3 + 2]!]!;
      a.set(positions[i0 * 3]!, positions[i0 * 3 + 1]!, positions[i0 * 3 + 2]!);
      b.set(positions[i1 * 3]!, positions[i1 * 3 + 1]!, positions[i1 * 3 + 2]!);
      c.set(positions[i2 * 3]!, positions[i2 * 3 + 1]!, positions[i2 * 3 + 2]!);
      tri.closestPointToPoint(p, closest);
      const dSq: number = closest.distanceToSquared(p);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestTri = t;
        tri.getBarycoord(closest, bary);
        bestBaryX = bary.x;
        bestBaryY = bary.y;
        bestBaryZ = bary.z;
      }
    }
    if (bestTri < 0 || bestDistSq > distLimitSq)
      return { preserved: false, maxNormalAngleDegrees: 180 };

    const i0: number = reduced.vertices[reduced.indices[bestTri * 3]!]!;
    const i1: number = reduced.vertices[reduced.indices[bestTri * 3 + 1]!]!;
    const i2: number = reduced.vertices[reduced.indices[bestTri * 3 + 2]!]!;

    if (colorAttr !== null) {
      for (let k: number = 0; k < colorAttr.itemSize; ++k) {
        const expected: number = readComponent(colorAttr, v, k);
        const interp: number =
          bestBaryX * readComponent(colorAttr, i0, k) +
          bestBaryY * readComponent(colorAttr, i1, k) +
          bestBaryZ * readComponent(colorAttr, i2, k);
        if (Math.abs(expected - interp) > COLOR_ATTRIBUTE_TOLERANCE)
          return { preserved: false, maxNormalAngleDegrees: 180 };
      }
    }

    if (uvAttr !== null) {
      for (let k: number = 0; k < uvAttr.itemSize; ++k) {
        const expected: number = readComponent(uvAttr, v, k);
        const interp: number =
          bestBaryX * readComponent(uvAttr, i0, k) +
          bestBaryY * readComponent(uvAttr, i1, k) +
          bestBaryZ * readComponent(uvAttr, i2, k);
        if (Math.abs(expected - interp) > UV_ATTRIBUTE_TOLERANCE)
          return { preserved: false, maxNormalAngleDegrees: 180 };
      }
    }

    if (normalAttr !== null) {
      const ex: number = normalAttr.getX(v);
      const ey: number = normalAttr.getY(v);
      const ez: number = normalAttr.getZ(v);
      const ix: number =
        bestBaryX * normalAttr.getX(i0) +
        bestBaryY * normalAttr.getX(i1) +
        bestBaryZ * normalAttr.getX(i2);
      const iy: number =
        bestBaryX * normalAttr.getY(i0) +
        bestBaryY * normalAttr.getY(i1) +
        bestBaryZ * normalAttr.getY(i2);
      const iz: number =
        bestBaryX * normalAttr.getZ(i0) +
        bestBaryY * normalAttr.getZ(i1) +
        bestBaryZ * normalAttr.getZ(i2);
      const iLen: number = AutoMovieGeometryMath.hypot(ix, iy, iz);
      const eLen: number = AutoMovieGeometryMath.hypot(ex, ey, ez);
      if (iLen <= 0 || eLen <= 0)
        return { preserved: false, maxNormalAngleDegrees: 180 };
      const cosAngle: number = Math.max(
        -1,
        Math.min(1, (ex * ix + ey * iy + ez * iz) / (eLen * iLen)),
      );
      const angleDeg: number = AutoMovieGeometryMath.acos(cosAngle) * RAD_TO_DEG;
      if (angleDeg > maxNormalAngleDegrees) maxNormalAngleDegrees = angleDeg;
    }
  }
  return { preserved: true, maxNormalAngleDegrees };
}
