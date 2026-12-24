/** What the steps of a frame left by more than the tolerance. */
export interface ILooseFault {
  /** What was measured. */
  readonly value: number;

  /** What it says. */
  readonly reason: string;
}
