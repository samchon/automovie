/** The end of a step in which a hold or a joint parts. */
export interface ILooseParting {
  /** Its second. */
  readonly second: number;

  /** What the hold or the joint gets then, over what it bears, or `null` where it is not known. */
  readonly loaded: number | null;

  /** Whether the last try left more than half of the time in which it may part. */
  readonly isSlow: boolean;
}
