import { prepareBoxTree } from "../internal/surface-crossing/prepareBoxTree";

/** Find which of many moving boxes meet. */
export namespace AutoMoviePhysicsBoxTree {
  /** The boxes at hand. Each stands under a number that the caller gives. */
  export interface ITree {
    /**
     * Put a box in, or move the one of that number.
     *
     * @param box Its least and its greatest corner, six numbers. They are copied.
     */
    readonly put: (part: number, box: ArrayLike<number>) => void;

    /**
     * Take a box out. A number that has none changes nothing.
     */
    readonly drop: (part: number) => void;

    /**
     * Visit the number of each box that meets a box, those that only touch it too, in no order
     * that means anything. The boxes stay as they are until the visit ends.
     */
    readonly visit: (box: ArrayLike<number>, visit: (part: number) => void) => void;
  }

  /**
   * Begin without a box.
   *
   * A box that moves on steadily keeps its place in the tree for a few steps, whatever its size,
   * and one at rest costs nothing. That changes only the cost: what is visited follows from the
   * boxes as they were last put in. A tree belongs to one caller.
   *
   * @reference [Bullet](https://github.com/bulletphysics/bullet3): the tree of boxes that keeps
   *   its leaves while a wide box holds them
   */
  export function prepare(): ITree {
    return prepareBoxTree();
  }
}
