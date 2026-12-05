import type { IBranch as ITreeLimbsBranch } from "./IBranch";

/**
 * The load a branch bears a distance from its root.
 *
 * @param branch The branch.
 * @param out Metres from the trunk face.
 * @returns Newtons.
 */
export function limit(branch: ITreeLimbsBranch, out: number): number {
  return (branch.load * (branch.length / 2)) / Math.max(0.05, out);
}
