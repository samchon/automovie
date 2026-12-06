/**
 * One piece of a sampled trajectory, between two of its breaks.
 */
export interface IPrepareHumanSampledTrajectoryLayPiece {
  /**
   * The second the piece ends at.
   */
  end: number;

  /**
   * Its trajectory through all its knots.
   */
  trajectory: (t: number) => number[];
}
