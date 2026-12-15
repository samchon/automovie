/** Admitted key values and, for polynomial channels, their one-sided rates. */
export interface IHumanKeyReader {
  at(t: number): readonly number[];

  /** Rates per second. Rotations and arbitrary samples have no polynomial rates. */
  rate?: (t: number, incoming: boolean) => readonly number[];
}
