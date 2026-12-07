/** A fragment's fingering and its difficulty. */
export interface IFingered {
  /** Each note's finger, 1 (thumb) to 5 (little finger). */
  fingers: number[];
  /** The summed difficulty, the rules' points. */
  cost: number;
}
