/** A linked feature track that registered views observe but that gave no point. */
export interface IAutoMovieRecoverySceneTrackRefusal {
  /** Identity of the linked track. */
  id: number;

  /** What spoke against its point, such as depth, parallax or pixel error. */
  reasons: string[];
}
