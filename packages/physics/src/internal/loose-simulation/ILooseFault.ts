/** What the steps of a frame left by more than the tolerance. */
export interface ILooseFault {
  /** What was measured. */
  readonly value: number;

  /** What it says. */
  readonly reason: string;

  /** Whether something may have gone through another, which no later step takes back. */
  readonly passes: boolean;
}
