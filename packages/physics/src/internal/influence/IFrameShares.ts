/** The share by which each member carries a frame that is made of others, read together with its place. */
export interface IFrameShares {
  /** One number for each member that counts. */
  readonly shares: readonly number[];

  /** Those of each member itself, `null` for one that no others make. */
  readonly members: readonly (IFrameShares | null)[];
}
