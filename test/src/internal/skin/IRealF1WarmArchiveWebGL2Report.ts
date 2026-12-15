/**
 * WebGL2 verification report returned by `checkRealF1WarmArchiveWebGL2` for a
 * real warm-cached F1 prepared skin archive (#5149, #5152, #5154).
 */
export interface IRealF1WarmArchiveWebGL2Report {
  /** Encoded F1 `.skin` archive size in bytes read from disk. */
  readonly archiveBytes: number;

  /** Wall-clock milliseconds spent decoding the verified F1 archive. */
  readonly decodeMs: number;

  /** Wall-clock milliseconds spent in `AutoMovieRenderPreparedModel.prepare`. */
  readonly prepareMs: number;

  /** Wall-clock milliseconds spent in `prepared.instantiate`. */
  readonly instantiateMs: number;

  /** Number of split skinned pieces visited by `AutoMovieRenderSkinReadback`. */
  readonly pieceCount: number;

  /** Source body mesh vertex count read from unboxed typed buffers. */
  readonly bodyVertices: number;

  /** Number of morph targets declared on the real F1 body mesh. */
  readonly morphTargetCount: number;

  /** `prepared.morphBytes` reported on the real F1 prepared model. */
  readonly preparedMorphBytes: number;

  /** `group.userData.automovieMorphBytes` reported on the real F1 instance. */
  readonly groupMorphBytes: number;

  /** `measureAutoMovieRenderInventory` sparse morph `textureBytes` on the real F1 model. */
  readonly inventoryMorphBytes: number;

  /** Total accumulated WebGL2 error codes across all real-F1 passes. */
  readonly glErrorCount: number;

  /** Count of lit non-black RGBA pixels drawn on the real-F1 beauty pass. */
  readonly litNonEmptyPixels: number;

  /**
   * Count of split `PosedSkinnedMesh` pieces whose culling sphere fell back
   * from conservative `O(J + T_active)` bounds to exact CPU vertex skinning.
   */
  readonly cullingExactFallbacks: number;

  /** Maximum GPU-vs-CPU vertex error in metres across all F1 pieces in posed + expressed state. */
  readonly maxInitialGpuError: number;

  /** Maximum GPU-vs-CPU vertex error in metres across all F1 pieces after live `applyShape`. */
  readonly maxPostApplyShapeGpuError: number;

  /** Average wall-clock milliseconds per warm `applyExpression` + `applyPose` frame (10 frames). */
  readonly applyPoseAvgMs: number;

  /** Average wall-clock milliseconds per live `applyShape` edit on real F1 (10 steps). */
  readonly applyShapeAvgMs: number;

  /** Resident WebGL2 geometry count at step 0 of the real-F1 `applyShape` drag loop. */
  readonly memoryGeometriesStep0: number;

  /** Resident WebGL2 geometry count at the final step of the real-F1 `applyShape` drag loop. */
  readonly memoryGeometriesStepLast: number;

  /** Resident WebGL2 texture count at step 0 of the real-F1 `applyShape` drag loop. */
  readonly memoryTexturesStep0: number;

  /** Resident WebGL2 texture count at the final step of the real-F1 `applyShape` drag loop. */
  readonly memoryTexturesStepLast: number;

  /**
   * Whether `prepared.bodyMesh` kept its lazy `positions`, `normals` and
   * `indices` getters unmaterialized throughout prepare, playback, readback,
   * standalone `applyShape`, and end-to-end `#5154` `AutoMovieHumanParametricShape`
   * preparation and evaluation.
   */
  readonly lazyGettersPreserved: boolean;

  /** Wall-clock milliseconds spent in `AutoMovieHumanParametricShape.prepare` on the decoded warm F1 archive. */
  readonly parametricPrepareMs: number;

  /** Whether evaluating neutral F1 native fields produced `identity: true` and `Object.is` bit-exact positions. */
  readonly parametricNeutralIdentityExact: boolean;

  /** Average wall-clock milliseconds per `AutoMovieHumanParametricShape.evaluate` call across 10 real slider steps. */
  readonly parametricEvaluateAvgMs: number;

  /** Average wall-clock milliseconds per combined `evaluate + applyShape` drag step across 10 real slider steps. */
  readonly parametricEndToEndAvgMs: number;

  /** Maximum Euclidean rest-vertex displacement in metres produced by the real supported slider edit. */
  readonly parametricMaxDisplacementM: number;

  /** Maximum GPU-vs-CPU readback error in metres after real `#5154` `evaluate + applyShape` and `applyPose`. */
  readonly parametricPostEditGpuError: number;

  /** Whether restoring neutral native fields after editing returned `identity: true`. */
  readonly parametricRestoreIdentityExact: boolean;

  /** Maximum CPU rest-position or WebGL2 readback error in metres after restoring neutral native fields. */
  readonly parametricRestoreMaxErrorM: number;
}
