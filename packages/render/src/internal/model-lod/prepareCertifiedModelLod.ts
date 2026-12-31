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
/**
 * Linear colour, just under half of the smallest step that an 8-bit sRGB channel
 * shows. That step is 1 / (255 * 12.92), at the dark end of the curve.
 */
const COLOR_ATTRIBUTE_TOLERANCE: number = 1.5e-4;
const UV_ATTRIBUTE_TOLERANCE: number = 1e-3;
/**
 * Stop refining the angular bound within a tenth of the default 0.5 degree view limit.
 * Selection still compares the upper bound with the full requested limit.
 */
const NORMAL_SLACK_DEGREES: number = 0.05;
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
 *   any mismatched or translated unrelated buffer, or another attribute set.
 * - Preserves exact attribute TypedArray constructors and `normalized` flags
 *   (e.g. `Uint8Array` normalized color stays `Uint8Array` normalized). A
 *   source without normals gives tiers without normals.
 * - Holds the drawn `color` and `uv` to their limits over both whole surfaces
 *   before admitting a reduced tier, so another diagonal between kept vertices
 *   counts too. The certificate gets the greatest turn of a normal at a source
 *   vertex, and the tier an upper bound of the turn anywhere.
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
      maxNormalAngleDegrees: 0,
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
    let decodedPositions: ArrayLike<number> | undefined;
    const positions = (): ArrayLike<number> => {
      decodedPositions ??= decodeRows(posAttr);
      return decodedPositions;
    };
    const indices: ArrayLike<number> = indexAttr.array;
    const expectedUses: number = props.expectedUses ?? 1;
    const minUses: number = props.minUses ?? 2;
    // Every candidate compares the same decoded rows of the source.
    let decoded: ReadonlyMap<string, ISourceRows> | undefined;
    function sourceRows(): ReadonlyMap<string, ISourceRows> {
      decoded ??= decodeSourceRows(sourceGeometry);
      return decoded;
    }
    // A caller may supply a single-use lock iterator. Consume it at most once,
    // and only when there is a candidate to certify or generate.
    let prepared: AutoMovieGeometryMeshReduction.IPrepared | undefined;
    function reduction(): AutoMovieGeometryMeshReduction.IPrepared {
      prepared ??= AutoMovieGeometryMeshReduction.prepare({
        positions: positions(),
        indices,
        expectedUses,
        minUses,
        ...(props.lockedVertices === undefined
          ? {}
          : { lockedVertices: props.lockedVertices }),
        ...(props.faceGroups === undefined
          ? {}
          : { faceGroups: props.faceGroups }),
      });
      return prepared;
    }

    // 1. Independently certify any authored reduced candidate tiers first,
    //    verifying that authored.geometry actually matches authored.reduced.
    for (const authored of props.authoredTiers ?? []) {
      const keptNormalAngleDegrees: number | null = matchAuthoredGeometry(
        sourceGeometry,
        positions(),
        authored.geometry,
        authored.reduced,
      );
      if (keptNormalAngleDegrees === null) continue;
      const cert: AutoMovieGeometryMeshReduction.ICertificate =
        reduction().certify(authored.reduced, authored.error);
      if (!cert.certified || cert.reducedTriangleCount >= sourceTriangles) continue;
      const turn: INormalTurn | null = certifyTierAttributes(
        reduction(),
        sourceRows(),
        authored.reduced,
        authored.error,
        authored.geometry,
      );
      if (turn === null) continue;
      const mergedCert: AutoMovieGeometryMeshReduction.ICertificate = {
        ...cert,
        maxNormalAngleDegrees: Math.max(
          cert.maxNormalAngleDegrees,
          keptNormalAngleDegrees,
          turn.atVertices,
        ),
      };
      tiers.push({
        tierIndex: tiers.length,
        geometry: authored.geometry,
        triangles: mergedCert.reducedTriangleCount,
        certificate: mergedCert,
        maxNormalAngleDegrees: Math.max(mergedCert.maxNormalAngleDegrees, turn.anywhere),
        bytes: 0,
        authored: true,
      });
      ++certifiedTiers;
    }

    // 2. Generate camera-independent certified reduced tiers only when profitable.
    // Ignore non-positive or infinite error ceilings when deriving finite reduction tiers.
    const usable = (error: number): boolean => error > 0 && error < Infinity;
    skippedUnprofitable = expectedUses < minUses && props.errors.some(usable);
    const sortedErrors: number[] = skippedUnprofitable
      ? []
      : [...new Set(props.errors.filter(usable))].sort((a: number, b: number): number => a - b);
    for (const error of sortedErrors) {
      ++reductionAttempts;
      const result: AutoMovieGeometryMeshReduction.ICertifiedResult =
        reduction().reduceCertified(error);
      if (
        result.reduced === null ||
        !result.certificate.certified ||
        result.certificate.reducedTriangleCount >= sourceTriangles
      )
        continue;
      const turn: INormalTurn | null = certifyTierAttributes(
        reduction(),
        sourceRows(),
        result.reduced,
        error,
      );
      if (turn === null) continue;

      const mergedCert: AutoMovieGeometryMeshReduction.ICertificate =
        turn.atVertices > result.certificate.maxNormalAngleDegrees
          ? {
              ...result.certificate,
              maxNormalAngleDegrees: turn.atVertices,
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
        maxNormalAngleDegrees: Math.max(mergedCert.maxNormalAngleDegrees, turn.anywhere),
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

/**
 * Match an authored geometry with the reduction it declares. Give the greatest
 * angle between the normals of a kept vertex, in degrees, or null when the
 * geometry draws something else.
 */
function matchAuthoredGeometry(
  source: THREE.BufferGeometry,
  sourcePositions: ArrayLike<number>,
  authored: THREE.BufferGeometry,
  reduced: AutoMovieGeometryMeshReduction.IReduced,
): number | null {
  const authPos = authored.getAttribute("position");
  const authIdx = authored.getIndex();
  if (!(authPos instanceof THREE.BufferAttribute) || authIdx === null)
    return null;
  if (!isSupportedSourceGeometry(authored, authIdx.count)) return null;
  // An attribute that the source lacks would change the drawing too.
  for (const name of Object.keys(authored.attributes))
    if (source.getAttribute(name) === undefined) return null;
  if (
    authPos.itemSize !== 3 ||
    authPos.count !== reduced.vertices.length ||
    authIdx.count !== reduced.indices.length
  )
    return null;
  for (let i: number = 0; i < reduced.indices.length; ++i) {
    if (authIdx.array[i] !== reduced.indices[i]) return null;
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
      return null;
  }
  let maxNormalAngleDegrees: number = 0;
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
      return null;
    const tolerance: number =
      name === "uv" ? UV_ATTRIBUTE_TOLERANCE : COLOR_ATTRIBUTE_TOLERANCE;
    for (let i: number = 0; i < reduced.vertices.length; ++i) {
      const sv: number = reduced.vertices[i]!;
      if (name === "normal") {
        const angle: number | null = normalAngleDegrees(
          srcAttr.getX(sv), srcAttr.getY(sv), srcAttr.getZ(sv),
          dstAttr.getX(i), dstAttr.getY(i), dstAttr.getZ(i),
        );
        if (angle === null) return null;
        maxNormalAngleDegrees = Math.max(maxNormalAngleDegrees, angle);
        continue;
      }
      for (let c: number = 0; c < srcAttr.itemSize; ++c) {
        if (
          Math.abs(readComponent(dstAttr, i, c) - readComponent(srcAttr, sv, c)) >
          tolerance
        )
          return null;
      }
    }
  }
  return maxNormalAngleDegrees;
}

/**
 * The angle between two directions of any length, in degrees. The arctangent
 * keeps small angles, where a cosine would round to one. Null without a direction.
 */
function normalAngleDegrees(
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
): number | null {
  const a: number = AutoMovieGeometryMath.hypot(ax, ay, az);
  const b: number = AutoMovieGeometryMath.hypot(bx, by, bz);
  if (a <= 0 || b <= 0) return null;
  const px: number = ax / a, py: number = ay / a, pz: number = az / a;
  const qx: number = bx / b, qy: number = by / b, qz: number = bz / b;
  const sine: number = AutoMovieGeometryMath.hypot(
    py * qz - pz * qy,
    pz * qx - px * qz,
    px * qy - py * qx,
  );
  return AutoMovieGeometryMath.atan2(sine, px * qx + py * qy + pz * qz) * RAD_TO_DEG;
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

/**
 * Hold the colour and texture coordinates of a tier to their limits over both
 * whole surfaces, and bound the turn of its normals. Null where a limit breaks.
 *
 * An authored tier draws its own rows, one for each reduced vertex. A generated
 * tier copies those of the source. No turn refuses a tier here, since the limit
 * of a view decides that.
 *
 * @param distance The surface error for which the tier is certified.
 */
function certifyTierAttributes(
  reduction: AutoMovieGeometryMeshReduction.IPrepared,
  source: ReadonlyMap<string, ISourceRows>,
  reduced: AutoMovieGeometryMeshReduction.IReduced,
  distance: number,
  authored?: THREE.BufferGeometry,
): INormalTurn | null {
  if (source.size === 0) return { atVertices: 0, anywhere: 0 };
  const drawn = (name: string): { readonly reduced?: ArrayLike<number> } => {
    const attr = authored?.getAttribute(name);
    return attr instanceof THREE.BufferAttribute ? { reduced: decodeRows(attr) } : {};
  };
  const attributes: AutoMovieGeometryMeshReduction.IAttribute[] = [];
  for (const [name, limit] of [
    ["color", COLOR_ATTRIBUTE_TOLERANCE],
    ["uv", UV_ATTRIBUTE_TOLERANCE],
  ] as const) {
    const own: ISourceRows | undefined = source.get(name);
    if (own !== undefined)
      attributes.push({ source: own.rows, ...drawn(name), size: own.size, limit });
  }
  const normal: ISourceRows | undefined = source.get("normal");
  const { certified, maxVertexNormalAngleDegrees, maxNormalAngleDegrees } =
    reduction.certifyAttributes(reduced, {
      distance,
      attributes,
      ...(normal === undefined
        ? {}
        : {
            normals: {
              source: normal.rows,
              ...drawn("normal"),
              maxDegrees: 180,
              slackDegrees: NORMAL_SLACK_DEGREES,
            },
          }),
    });
  return certified
    ? { atVertices: maxVertexNormalAngleDegrees, anywhere: maxNormalAngleDegrees }
    : null;
}

/** How far a tier turns the normals of its source, in degrees. */
interface INormalTurn {
  /** Greatest turn at a source vertex that the tier removed. */
  readonly atVertices: number;
  /** Upper bound over both whole surfaces. */
  readonly anywhere: number;
}

/** The decoded rows of one attribute, one for each source vertex. */
interface ISourceRows {
  readonly rows: ArrayLike<number>;
  readonly size: number;
}

/** Decode the drawn attributes of a source other than its places. */
function decodeSourceRows(
  source: THREE.BufferGeometry,
): ReadonlyMap<string, ISourceRows> {
  const decoded: Map<string, ISourceRows> = new Map();
  for (const name of ["color", "uv", "normal"]) {
    const attr = source.getAttribute(name);
    if (attr instanceof THREE.BufferAttribute)
      decoded.set(name, { rows: decodeRows(attr), size: attr.itemSize });
  }
  return decoded;
}

/** The numbers that a draw reads. Only a normalized attribute needs a copy. */
function decodeRows(attr: THREE.BufferAttribute): ArrayLike<number> {
  const { itemSize } = attr;
  return attr.normalized
    ? Array.from({ length: attr.count * itemSize }, (_, i: number): number =>
        readComponent(attr, Math.floor(i / itemSize), i % itemSize),
      )
    : attr.array;
}
