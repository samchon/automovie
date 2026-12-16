export interface IEdges {
  y?: number;
  left?: number;
  right?: number;

  /**
   * A confirmed manual span defaults to exposed body edges. A clothing
   * envelope asserts that both body edges lie inside the outlined interval
   * at the same anatomical level. Unconfirmed or occluded edges are unknown.
   */
  evidence?: "surface" | "envelope" | "unknown";

  /**
   * Maximum outward allowance per envelope edge in original pixels.
   * Omit to withhold the bound until its allowance is known.
   *
   * @minimum 0
   */
  edgeError?: number;
}
