/** A number of a drawn model that the channels of its rig add to. */
export interface IDrivenNumber {
  /** What it is while every channel is 0. */
  readonly rest: number;

  /** Draw it. */
  readonly write: (value: number) => void;
}
