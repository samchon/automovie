/** Two audited segment indices whose overlap is bounded. */
export interface IHumanClearancePair {
  /** One part's index in the body's audited segments. */
  part: number;

  /** The other's. */
  other: number;
}
