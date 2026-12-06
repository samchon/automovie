/**
 * One shot a render range shows and its builder-owned source digest.
 */
export interface IProductionRangeSource {
  /**
   * The shot id.
   */
  shot: string;

  /**
   * The shot's current SHA-256 source fingerprint.
   */
  digest: string;
}
