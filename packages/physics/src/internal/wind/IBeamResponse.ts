/** A tapered cantilever's response to a uniform transverse load. */
export interface IBeamResponse {
  /** The tip's radius over the base's. */
  readonly taper: number;

  /**
   * The slope at the tip of the matching cylinder per unit of squared transverse
   * flow speed; the tapered tip's is this over `taper`.
   */
  readonly loadToSlope: number;

  /** The tip's displacement per unit of squared transverse flow speed, metres. */
  readonly loadToTip: number;

  /** The angular frequency of its one lumped mode, radians per second. */
  readonly omega: number;

  /** The damping ratio of that mode. */
  readonly damping: number;
}
