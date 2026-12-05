import type { IBole as ITreeLimbsBole } from "./IBole";
import type { IBranch as ITreeLimbsBranch } from "./IBranch";

/**
 * A tree.
 */
export interface ITree {
  /**
   * The prop's subject.
   */
  subject: string;

  /**
   * The bole.
   */
  bole: ITreeLimbsBole;

  /**
   * The branches, lowest first.
   */
  branches: ITreeLimbsBranch[];
}
