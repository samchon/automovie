/** A named instant at a share of the stroke. */
export interface IMark {
  /**
   * The event's name, numbered by the stroke.
   */
  name: string;

  /**
   * Its share of the stroke.
   */
  share: number;
}
