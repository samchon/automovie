/** Storage of one level of one face of a texture, or of a renderbuffer. */
export interface IGraphicsImage {
  /** Number WebGL gives the internal format. */
  readonly format: number;

  /** Number of the component type, or null when the format states its size. */
  readonly type: number | null;

  /** Width in texels. */
  readonly width: number;

  /** Height in texels. */
  readonly height: number;

  /** Slices, layers or samples, one for a plain image. */
  readonly count: number;
}
