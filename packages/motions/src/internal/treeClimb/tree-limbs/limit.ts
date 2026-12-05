import type { IBranch as ITreeLimbsBranch } from "./IBranch";

/**
 * The load a branch bears a distance from its root.
 * Parameter branch: The branch.
 * Parameter out: Metres from the trunk face.
 * Returns: Newtons.
 */
export function limit(branch: ITreeLimbsBranch, out: number): number {
  return (branch.load * (branch.length / 2)) / Math.max(0.05, out);
}
