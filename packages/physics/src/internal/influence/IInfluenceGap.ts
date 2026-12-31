import type { ISplitGap } from "./ISplitGap";

/** How far what an influence does to a whole body can differ between two states of its root at one second. */
export interface IInfluenceGap {
  /** The force, newtons. */
  readonly force: ISplitGap;

  /** The moment about the origin that the root has in each state, newton metres. */
  readonly moment: ISplitGap;
}
