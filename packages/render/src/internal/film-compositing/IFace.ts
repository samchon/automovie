/**
 * One cube face's view direction and up direction.
 */
export interface IFace {
  /**
   * World direction the face looks along.
   */
  forward: [number, number, number];

  /**
   * World direction of the face's up.
   */
  up: [number, number, number];
}
