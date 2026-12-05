/**
 * The shape of two offering arms over a difference in elbow height.
 */
export interface IHandshakeOfferShape {
  /**
   * How far the higher partner's upper arm lowers toward hanging, degrees.
   */
  lowered: number;

  /**
   * How far the higher forearm turns down and the lower forearm turns up from
   * the offering slope, degrees.
   */
  turn: number;
}
