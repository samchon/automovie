/**
 * A repetition's span with the route events it goes between and its side.
 */
export interface IWorkoutSpanBridge {
  /**
   * The span's place among the spans.
   */
  place: number;

  /**
   * The route event the span leaves.
   */
  was: string;

  /**
   * The route event the span reaches.
   */
  is: string;

  /**
   * Whether the repetition is done on the other side.
   */
  other: boolean;
}
