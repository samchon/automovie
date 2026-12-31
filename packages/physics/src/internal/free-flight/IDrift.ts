/** What a true flight is away from a given one at most, about the centre of mass. */
export interface IDrift {
  /** Metres between both centres of mass. */
  readonly place: number;

  /** Radians between both attitudes. */
  readonly turn: number;

  /** Metres per second between both speeds of the centre of mass. */
  readonly speed: number;

  /** Radians per second between both turning speeds. */
  readonly turning: number;

  /**
   * Root of twice the energy that the difference of the speeds would have in the true flight, `√(m |v|² + w · J w)`.
   *
   * It is kept beside both speeds, because a loss of both together lets it fall while either of them may grow.
   */
  readonly energy: number;
}
