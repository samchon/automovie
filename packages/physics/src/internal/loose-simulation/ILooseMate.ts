/** A triangle at the other side of a side. */
export interface ILooseMate {
  /** Its number. */
  readonly facet: number;

  /** Its corner at which this side begins. */
  readonly corner: number;

  /** Whether it goes along the side in the same direction, so that both are wound against each other. */
  readonly against: boolean;
}
