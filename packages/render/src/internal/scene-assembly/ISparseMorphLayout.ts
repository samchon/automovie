import type * as THREE from "three";

/**
 * Per-geometry compressed sparse row (CSR) GPU morph layout (#5149).
 *
 * Position deltas stay in full `RGBA32F` `(dx, dy, dz, targetIndex)` with an
 * `R32UI` prefix-sum offset table indexed by `gl_VertexID`, preserving exact
 * Float32 position precision and ascending target-index accumulation order
 * without allocating layers for untouched vertices. Normal deltas live in a
 * separate optional `RGBA16F` CSR stream allocated only when at least one
 * target supplies nonzero normal deltas, so targets with `normals === null`
 * consume zero GPU memory.
 */
export interface ISparseMorphLayout {
  /** Ordered morph target names corresponding to `morphTargetInfluences` slots. */
  readonly names: readonly string[];

  /** Number of vertices in the owning geometry. */
  readonly vertexCount: number;

  /** Number of morph targets in this region geometry. */
  readonly targetCount: number;

  /** CSR row pointers `[0 .. vertexCount]` into `posEntries`. */
  readonly posOffsets: Uint32Array;

  /** Packed `RGBA32F` `(dx, dy, dz, targetIndex)` position delta texels. */
  readonly posEntries: Float32Array;

  /** Exact number of nonzero `(vertex, target)` position delta entries. */
  readonly posEntryCount: number;

  /** `R32UI` texture backing `posOffsets`. */
  readonly posOffsetTexture: THREE.DataArrayTexture;

  /** Dimensions `(width, height, layers)` of `posOffsetTexture`. */
  readonly posOffsetSize: THREE.Vector3;

  /** `RGBA32F` texture backing `posEntries`. */
  readonly posEntryTexture: THREE.DataArrayTexture;

  /** Dimensions `(width, height, layers)` of `posEntryTexture`. */
  readonly posEntrySize: THREE.Vector3;

  /** True when at least one target in this geometry carries nonzero normal deltas. */
  readonly hasNormals: boolean;

  /** CSR row pointers `[0 .. vertexCount]` into `normEntries`, or null when `!hasNormals`. */
  readonly normOffsets: Uint32Array | null;

  /** Packed `RGBA16F` `(dnx, dny, dnz, targetIndex)` float16 bit patterns, or null when `!hasNormals`. */
  readonly normEntries: Uint16Array | null;

  /** Exact number of nonzero `(vertex, target)` normal delta entries. */
  readonly normEntryCount: number;

  /** `R32UI` texture backing `normOffsets`, or null when `!hasNormals`. */
  readonly normOffsetTexture: THREE.DataArrayTexture | null;

  /** Dimensions `(width, height, layers)` of `normOffsetTexture`, or null when `!hasNormals`. */
  readonly normOffsetSize: THREE.Vector3 | null;

  /** `RGBA16F` texture backing `normEntries`, or null when `!hasNormals`. */
  readonly normEntryTexture: THREE.DataArrayTexture | null;

  /** Dimensions `(width, height, layers)` of `normEntryTexture`, or null when `!hasNormals`. */
  readonly normEntrySize: THREE.Vector3 | null;

  /** Number of GPU textures owned by this layout (2 without normals, 4 with normals). */
  readonly textureCount: number;

  /** Exact declared uncompressed resident GPU texture bytes. */
  readonly bytes: number;

  /**
   * Monotonic entry-content revision incremented whenever in-place
   * `applyShape` morph-delta writes mutate `posEntries` or `normEntries`, so
   * CPU pose caches invalidate without forcing a full rest-position VBO upload.
   */
  version: number;

  /** Dispose all GPU textures owned by this layout (idempotent). */
  readonly dispose: () => void;
}
