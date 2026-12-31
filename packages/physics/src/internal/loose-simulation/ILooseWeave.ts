import type { IBoxTree } from "./IBoxTree";
import type { ILooseChains } from "./ILooseChains";
import type { ILooseCross } from "./ILooseCross";

/** How cords may meet each other between two known seconds. */
export interface ILooseWeave {
  /** How their pieces hang together. */
  readonly chains: ILooseChains;

  /** Every two cords that do not pass each other freely, by the first times the count of all cords plus the second. */
  readonly crosses: ReadonlyMap<number, ILooseCross>;

  /** Boxes of all pieces and the tree over them. Every search writes both for its own step. All spans of a request share them. */
  readonly treeCache?: {
    readonly boxes: Float64Array;
    tree: IBoxTree | null;
  };
}
