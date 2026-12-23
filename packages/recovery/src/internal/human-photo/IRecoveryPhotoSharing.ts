/** An admitted arrangement of unknown blocks. */
export interface IRecoveryPhotoSharing {
  /** Number of blocks of each kind. */
  readonly counts: Readonly<Record<string, number>>;
  /**
   * Block of one kind that an observation uses, counted from 0 with views
   * running fastest. Two observations share a block exactly if they get the
   * same number.
   */
  blockOf(kind: string, person: number, frame: number, view: number): number;
}
