/** What one FFmpeg picture encoder takes. */
export interface IVideoEncoder {
  /** The codec it writes, by FFprobe's name. */
  codec: string;

  /** The pixel formats it takes. */
  pixelFormats: readonly string[];

  /** The largest constant rate factor, or null for an encoder without one. */
  crf: number | null;
}
