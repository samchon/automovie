/** The end of a step in which a hold or a joint parts. */
export interface ILooseParting {
  /** Its second. */
  readonly second: number;

  /** What the hold or the joint gets then, over what it bears. */
  readonly loaded: number;

  /** Whether the last try left more than half of the time in which it may part. */
  readonly isSlow: boolean;
}
