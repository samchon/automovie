import type { IBole } from "./IBole";
import type { IBranch } from "./IBranch";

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
  bole: IBole;

  /**
   * The branches, lowest first.
   */
  branches: IBranch[];
}
