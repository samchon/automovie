/**
 * What a ball's bounce reads beyond a point's: how far its origin stands
 * above its underside, and its friction and gyration on the surface.
 */
export interface IHumanCustodyReboundBall {
  /**
   * The origin's height above the ball's underside at the release, metres.
   */
  lift: number;

  /**
   * Coulomb's friction coefficient on the surface; 0 for none.
   */
  friction: number;

  /**
   * The gyration ratio `I / (m r²)`: 2/5 a solid, 2/3 a thin shell.
   */
  gyration: number;
}
