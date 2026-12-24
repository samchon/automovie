/** How many bodies to generate and over how many controls. */
export interface IPhotoControlDesign {
  /** Number of controls each row holds. */
  readonly axes: number;

  /** Training rows, a power of two. */
  readonly training: number;

  /** Validation rows, a power of two no larger than the training block. */
  readonly validation: number;

  /** Pairs per control that differ only in that control's two ends. */
  readonly pairs: number;
}
