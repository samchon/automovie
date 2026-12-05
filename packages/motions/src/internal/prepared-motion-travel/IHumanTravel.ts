/**
 * How far a frame can move over a span, never less than it does.
 */
export interface IHumanTravel {
  /** Its origin's travel, metres. */
  place: number;

  /** Its turn, radians. */
  turn: number;
}
