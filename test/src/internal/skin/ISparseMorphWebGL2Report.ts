import type { IUploads } from "./countUploads";

/**
 * WebGL2 verification report returned by `checkSparseMorphWebGL2` for
 * multi-region CSR sparse morphs, wear/unskinned/outline paths, post-`applyShape`
 * GPU readback parity, 1,000-step GPU memory invariance, and VRAM accounting
 * (#5149, #5154, #5151 B7).
 */
export interface ISparseMorphWebGL2Report {
  /** Number of drawn skinned pieces visited by `AutoMovieRenderSkinReadback`. */
  readonly pieceCount: number;

  /** Maximum GPU-vs-CPU vertex error in metres on the initial posed multi-region frame. */
  readonly maxInitialGpuError: number;

  /** Maximum GPU-vs-CPU vertex error in metres after full `applyShape`. */
  readonly maxPostApplyShapeGpuError: number;

  /** Maximum GPU-vs-fresh-model vertex error in metres after full `applyShape`. */
  readonly maxPostApplyShapeVsFreshError: number;

  /** Maximum GPU-vs-CPU vertex error in metres after `morphDeltas`-only `applyShape`. */
  readonly maxMorphDeltasOnlyGpuError: number;

  /** Maximum GPU-vs-CPU vertex error in metres across 16 simultaneous targets at head height with 8-slot DQ skinning. */
  readonly maxDenseMultiTargetGpuError: number;

  /** Maximum GPU-vs-CPU `objectNormal` error across 16 simultaneous targets (`RGBA16F` normals) with 8-slot DQ skinning. */
  readonly maxNormalReadbackGpuError: number;

  /** WebGL2 error count during the film indirect occlusion prepass + beauty pass on a sparse-morphed 8-slot DQ character. */
  readonly filmOcclusionGlError: number;

  /** Count of lit non-black RGBA pixels drawn by the film indirect occlusion + beauty pass. */
  readonly filmOcclusionLitPixels: number;

  /** Maximum CPU vertex position error on a cloned non-skinned sparse-morphed mesh. */
  readonly unskinnedCloneError: number;

  /** Total accumulated WebGL2 error codes observed across all passes. */
  readonly glErrorCount: number;

  /** Count of lit non-black RGBA pixels drawn on the multi-region beauty pass. */
  readonly litNonEmptyPixels: number;

  /** WebGL2 error count on the worn morphed mesh render pass. */
  readonly wornGlError: number;

  /** WebGL2 error count on the unskinned morphed mesh render pass. */
  readonly unskinnedGlError: number;

  /** WebGL2 error count on the post-`applyShape` outline pass. */
  readonly outlineGlError: number;

  /** Resident WebGL2 geometry count at step 0 of the 1,000-step drag loop. */
  readonly memoryGeometriesStep0: number;

  /** Resident WebGL2 geometry count at step 999 of the 1,000-step drag loop. */
  readonly memoryGeometriesStep999: number;

  /** Resident WebGL2 texture count at step 0 of the 1,000-step drag loop. */
  readonly memoryTexturesStep0: number;

  /** Resident WebGL2 texture count at step 999 of the 1,000-step drag loop. */
  readonly memoryTexturesStep999: number;

  /** `prepared.morphBytes` reported on the multi-region model. */
  readonly preparedMorphBytes: number;

  /** `group.userData.automovieMorphBytes` reported on the multi-region instance. */
  readonly groupMorphBytes: number;

  /** `measureAutoMovieRenderInventory` sparse morph `textureBytes` on the multi-region model. */
  readonly inventoryMorphBytes: number;

  /** `prepared.morphBytes` reported on the 60k-vertex master-LOD sparse morph fixture. */
  readonly lod60kMorphBytes: number;

  /** `measureAutoMovieRenderInventory` sparse morph `textureBytes` on the 60k-vertex fixture. */
  readonly lod60kInventoryMorphBytes: number;

  /** Bytes the moved vertices and row starts of the 60k-vertex fixture take. */
  readonly lod60kLeastMorphBytes: number;

  /** The same bytes with the largest padding its tables may have. */
  readonly lod60kMostMorphBytes: number;

  /** Uploads of a frame in which only the pose and the weights changed. */
  readonly poseUploads: IUploads;

  /** Uploads of a frame in which `applyShape` also changed the shape. */
  readonly shapeUploads: IUploads;

  /** Bytes of rest shape that this `applyShape` says it rewrote. */
  readonly writtenRestBytes: number;

  /** Bytes of morph entries that this `applyShape` says it rewrote. */
  readonly writtenMorphBytes: number;
}
