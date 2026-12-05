/**
 * A signed depth and the joint owning the nearest holder surface.
 */
export interface ICollisionDepth {
  /**
   * Signed distance in metres, negative inside.
   */
  readonly separation: number;
  /**
   * Joint of the nearest holder surface, when the holder is a labelled skin.
   */
  readonly joint?: string;
}
