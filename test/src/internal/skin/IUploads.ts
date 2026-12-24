/** Bytes that a page gave to its graphics card. */
export interface IUploads {
  /** Bytes of vertex and index buffers. */
  readonly buffers: number;

  /** Bytes of textures. */
  readonly textures: number;
}
