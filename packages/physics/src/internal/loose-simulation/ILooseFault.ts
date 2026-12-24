/** Why steps of some length do not keep the laws. */
export interface ILooseFault {
  /** What was measured. */
  readonly value: number;

  /** What it says. */
  readonly reason: string;
}
