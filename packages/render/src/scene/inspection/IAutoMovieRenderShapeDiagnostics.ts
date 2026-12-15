import type { IAutoMovieRenderDetachedGpuBytes } from "../assembly/IAutoMovieRenderDetachedGpuBytes";

/**
 * Opt-in deterministic work and GPU upload byte counters emitted for one
 * `IAutoMovieRenderModelInstance.applyShape` call (#5149, #5154).
 *
 * Collected only when `IAutoMovieRenderShapeUpdate.onDiagnostics` is supplied;
 * omitted callbacks incur zero counter or allocation overhead on the normal
 * render path.
 */
export interface IAutoMovieRenderShapeDiagnostics {
  /** Number of drawn pieces whose rest position and normal buffers were rewritten. */
  readonly restPiecesWritten: number;

  /** Number of piece geometries newly detached from the template during this call. */
  readonly geometriesDetached: number;

  /** Total drawn vertex positions scattered across rewritten pieces. */
  readonly restVerticesScattered: number;

  /** Total rest VBO bytes scheduled for GPU upload (`position` + `normal`). */
  readonly restUploadBytes: number;

  /** Number of parts that recomputed area-weighted rest normals on the CPU. */
  readonly normalRecomputeParts: number;

  /** Number of morphed pieces whose CSR entry textures were newly detached during this call. */
  readonly morphLayoutsDetached: number;

  /** Number of `(piece, target)` morph delta groups written into CSR entry textures. */
  readonly morphTargetsWritten: number;

  /** Number of CSR position delta entries written into `RGBA32F` entry buffers. */
  readonly morphPosEntriesWritten: number;

  /** Number of CSR normal delta entries written into `RGBA16F` entry buffers. */
  readonly morphNormEntriesWritten: number;

  /** Total CSR morph entry texture bytes scheduled for GPU upload (`posEntryTexture` + `normEntryTexture`). */
  readonly morphUploadBytes: number;

  /** Number of bone rest transforms applied to the live rig. */
  readonly restBonesUpdated: number;

  /** Number of skeletons whose inverse bind matrices were refreshed. */
  readonly skeletonsRebound: number;

  /** True when the instance's pose writer was rebound during this call. */
  readonly poseWriterRebound: boolean;

  /** Cumulative detached GPU bytes owned exclusively by this instance after this call. */
  readonly detachedGpuBytes: IAutoMovieRenderDetachedGpuBytes;
}
