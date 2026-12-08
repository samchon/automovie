/**
 * How output frames split into render ranges.
 */
export interface IProductionRangePartition {
  /**
   * The most output frames one range holds, a positive safe integer.
   */
  chunkFrames: number;

  /**
   * Each shot's builder-owned SHA-256 source fingerprint, by shot id.
   */
  sourceFingerprints: Readonly<Record<string, string>>;
}
