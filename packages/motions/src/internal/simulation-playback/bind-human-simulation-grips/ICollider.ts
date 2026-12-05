/**
 * A collider on a segment, by bone and shape id.
 */
export interface ICollider {
  /**
   * The segment's bone.
   */
  bone: string;

  /**
   * The shape's id within the segment.
   */
  shape: string;
}
