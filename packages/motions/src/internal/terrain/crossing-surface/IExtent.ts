/**
 * A level top's edges and height in the crossing frame, metres.
 */
export interface IExtent {
  /**
   * The edge at the lower x.
   */
  left: number;

  /**
   * The edge at the higher x.
   */
  right: number;

  /**
   * The edge nearer the entry.
   */
  near: number;

  /**
   * The edge farther along the path.
   */
  far: number;

  /**
   * The surface's height above the frame's origin.
   */
  height: number;
}
