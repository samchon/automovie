/**
 * The time map of a TOPP-RA parameterisation (`ConstAccel`).
 */
export interface IHumanPathParameterizationTimed {
  /**
   * The instant each gridpoint is reached, from zero (`m_ts`).
   */
  times: number[];

  /**
   * The path velocity ṡ at each gridpoint (`m_vs`).
   */
  velocities: number[];

  /**
   * The constant path acceleration over each interval (`m_us`).
   */
  accelerations: number[];
}
