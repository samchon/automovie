/** What three.js does not evaluate by itself in a drawn skin. */
export interface ISkinDeformationProps {
  /** Whether the skin blends dual quaternions instead of matrices. */
  readonly dualQuaternion: boolean;

  /** Whether a vertex has influences beyond the four attributes. */
  readonly skinRest: boolean;

  /** Whether the weights change along the surface. */
  readonly skinSlopes: boolean;

  /** Whether the geometry carries sparse morph targets. */
  readonly sparseMorph: boolean;
}
