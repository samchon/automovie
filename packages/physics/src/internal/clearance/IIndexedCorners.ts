/** A turned face retains the first index of its original triangle for exact projection. */
export interface IIndexedCorners extends Float64Array {
  readonly source?: Uint32Array;
  /** Original supports for refining a turned face after tree reordering. */
  readonly mesh?: {
    readonly positions: Float64Array;
    readonly indices: Uint32Array;
    readonly turns: Float64Array;
    readonly turnError: number;
  };
}
