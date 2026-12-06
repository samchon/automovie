/**
 * A key of any channel.
 */
export interface IKey {
  /** Whether it is a stop, a pass or a velocity key. */
  type: string;

  /** Its second. */
  time: number;
}
