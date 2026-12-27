/** Reads what a context's format numbers mean. */
export interface IGraphicsFormats {
  /** Bytes of one image of a format and component type, or null when unknown. */
  readonly bytes: (
    format: number,
    type: number | null,
    width: number,
    height: number,
  ) => number | null;

  /** Its name in WebGL, or its number. */
  readonly name: (format: number) => string;
}
