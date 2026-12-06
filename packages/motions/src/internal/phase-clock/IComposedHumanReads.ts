/**
 * A primitive's prepared prerequisites and its known demand alternatives.
 */
export interface IComposedHumanReads {
  read: (t: number) => number;
  options: readonly number[];
}
