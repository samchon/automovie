

/** The posed material frames and their hinge state during the swing. */
export interface IPoleVaultBendChain {
  /**
   * The chain's chord from the tip to the top hand, metres.
   */
  chord: number;

  /**
   * The direction of the link the top hand holds from that chord, radians,
   * toward the bow.
   */
  top: number;
}
