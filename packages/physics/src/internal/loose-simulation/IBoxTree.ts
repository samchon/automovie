/**
 * A tree over boxes along the axes of the world. Each box has six numbers: its least corner and then
 * its greatest one.
 *
 * The nodes stand in the order in which a search goes through them, so the first child follows its
 * parent. The shape of the tree stays when its boxes move, and they are fitted anew.
 */
export interface IBoxTree {
  /** Numbers of the boxes in the order of the leaves. */
  readonly order: Int32Array;

  /** Box of each node around everything below it, six numbers each. */
  readonly nodes: Float64Array;

  /** Number of the node behind everything below this one. */
  readonly nexts: Int32Array;

  /** Place in `order` of the first box of a leaf, or -1 for a branch. */
  readonly firsts: Int32Array;

  /** How many boxes a leaf holds. 0 for a branch. */
  readonly counts: Int32Array;

  /** Greatest number of the boxes below each node. */
  readonly lasts: Int32Array;
}
