/** The fixed prop a stroke strikes and its upward-facing surface. */
export interface IPercussionStrokeTarget {
  /** The prop's subject. */
  subject: string;
  /** Its surface contact's id (`head`, `edge`). */
  site: string;
  /** The parameter naming the prop, for refusals (`drum`, `cymbal`). */
  axis: string;
}
