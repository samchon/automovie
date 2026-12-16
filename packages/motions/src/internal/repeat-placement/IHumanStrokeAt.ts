/**
 * Where a second falls on a stroke: its cycle's amplitude, the ratio of the
 * cycle it has run and the swing there, the cycle's amplitude already applied.
 */
export interface IHumanStrokeAt {
  /**
   * The cycle's amplitude, a share of the nominal stroke.
   */
  amplitude: number;

  /**
   * The ratio of the cycle run.
   *
   * @minimum 0
   * @maximum 1
   */
  ratio: number;

  /**
   * The swing at that ratio, the amplitude applied.
   */
  swing: number;
}
