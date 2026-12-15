/**
 * Deterministic breakdown of shared template CSR sparse GPU morph upload
 * allocations across all pieces of a prepared render model (#5149).
 */
export interface IAutoMovieRenderMorphUploadStats {
  /** Number of drawn pieces carrying a CSR sparse morph layout. */
  readonly pieceCount: number;

  /** Sum of drawn vertex counts across all sparse-morphed pieces. */
  readonly vertexCount: number;

  /** Sum of local target counts across all sparse-morphed pieces. */
  readonly targetCount: number;

  /** Total nonzero CSR position delta entries packed into `RGBA32F` textures. */
  readonly posEntryCount: number;

  /** Total nonzero CSR normal delta entries packed into `RGBA16F` textures. */
  readonly normEntryCount: number;

  /** Total resident GPU textures allocated for sparse morphs (offsets + entries). */
  readonly textureCount: number;

  /** Total `R32UI` position offset texture bytes (`4 B/texel`). */
  readonly posOffsetBytes: number;

  /** Total `RGBA32F` position entry texture bytes (`16 B/texel`). */
  readonly posEntryBytes: number;

  /** Total `R32UI` normal offset texture bytes (`4 B/texel`). */
  readonly normOffsetBytes: number;

  /** Total `RGBA16F` normal entry texture bytes (`8 B/texel`). */
  readonly normEntryBytes: number;

  /**
   * Total uncompressed resident GPU texture bytes across all sparse morph
   * layouts (`posOffsetBytes + posEntryBytes + normOffsetBytes + normEntryBytes`).
   */
  readonly totalBytes: number;
}
