/** The pace of a team ball skill, seconds. */
export interface ITeamSeconds {
  /**
   * From the stand to the set.
   *
   * @exclusiveMinimum 0
   */
  readonly gather: number;

  /**
   * The set held.
   *
   * @minimum 0
   */
  readonly pause: number;

  /**
   * From the set to the ball, or down with a dribbled one.
   *
   * @exclusiveMinimum 0
   */
  readonly attack: number;

  /**
   * From the ball to the end of the follow-through, or up again to a dribbled one.
   *
   * @exclusiveMinimum 0
   */
  readonly follow: number;

  /**
   * The follow-through held.
   *
   * @minimum 0
   */
  readonly hold: number;

  /**
   * Back to the stand.
   *
   * @exclusiveMinimum 0
   */
  readonly recover: number;
}
