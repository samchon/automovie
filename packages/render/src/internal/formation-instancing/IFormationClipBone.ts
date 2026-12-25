/** One bone segment of a crowd prototype, in its rest frame with the rows that pose both ends. */
export interface IFormationClipBone {
  /** Row index in the baked cycle table that poses the parent joint. */
  readonly parent: number;

  /** Row index in the baked cycle table that poses the child joint. */
  readonly child: number;

  /** Parent joint rest position in model rest space, metres. */
  readonly from: readonly [number, number, number];

  /** Child joint rest position in model rest space, metres. */
  readonly to: readonly [number, number, number];
}
