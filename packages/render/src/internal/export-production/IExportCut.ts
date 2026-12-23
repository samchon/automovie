/** What a channel shows at an instant that a sampler alone cannot tell. */
export interface IExportCut {
  /** Value up to the instant. */
  readonly before: number[];

  /** Value at the instant and after it. Omit where the sampler gives it. */
  readonly at?: number[];
}
