/** Two links whose movement against each other changes the surface of a skin. */
export interface IStagedFold {
  /** Number of the link that it is seen from. */
  readonly from: number;

  /** Number of the link whose skin moves. */
  readonly to: number;

  /** Greatest distance of that skin from the origin of its link, metres. */
  readonly radius: number;
}
