/** Bytes that a page gave to its graphics card. */
export interface IUploads {
  /** Bytes of vertex and index buffers. */
  readonly buffers: number;

  /** Bytes of textures. */
  readonly textures: number;
}

/**
 * Count the bytes that every later call of a WebGL context uploads.
 *
 * The work of an update is counted and not timed, so the count is the same on
 * every machine. A call that only reserves memory carries no data and counts as
 * nothing.
 *
 * @returns A reader of the bytes since it was last called.
 */
export function countUploads(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
): () => IUploads {
  let buffers: number = 0;
  let textures: number = 0;
  const calls: Record<string, (...args: never[]) => unknown> = gl as never;
  for (const name of ["bufferData", "bufferSubData"]) {
    const call: (...args: never[]) => unknown = calls[name]!;
    calls[name] = (...args: never[]): unknown => {
      buffers += readBytes(args);
      return call.apply(gl, args);
    };
  }
  for (const name of ["texImage2D", "texSubImage2D", "texImage3D", "texSubImage3D"]) {
    const call: ((...args: never[]) => unknown) | undefined = calls[name];
    if (call === undefined) continue;
    calls[name] = (...args: never[]): unknown => {
      textures += readBytes(args);
      return call.apply(gl, args);
    };
  }
  return (): IUploads => {
    const uploads: IUploads = { buffers, textures };
    buffers = 0;
    textures = 0;
    return uploads;
  };
}

/** The bytes a call reads: its array, or the part a start and a length name. */
function readBytes(args: readonly unknown[]): number {
  const index: number = args.findIndex((arg: unknown): boolean => ArrayBuffer.isView(arg));
  if (index < 0) return 0;
  const array: ArrayBufferView & { BYTES_PER_ELEMENT?: number } = args[index] as ArrayBufferView;
  const length: unknown = args[index + 2];
  return typeof length === "number" && length > 0
    ? length * (array.BYTES_PER_ELEMENT ?? 1)
    : array.byteLength;
}
