/**
 * A delivered pixel count and its packed occupancy in native row order.
 */
export interface ICount {
  /**
   * Number of delivered pixels with at least one subject sample.
   */
  count: number;

  /**
   * One bit per delivered pixel, low bit first, when requested.
   */
  occupancy: Uint8Array | undefined;
}
