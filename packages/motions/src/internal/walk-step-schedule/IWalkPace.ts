/** A walk's step timing and the pelvis travel it maps time to. */
export interface IWalkPace {
  /**
   * The number of steps to the closing pair.
   */
  steps: number;

  /**
   * The step period, seconds.
   */
  period: number;

  /**
   * The swing's duration, seconds.
   */
  swing: number;

  /**
   * The last heel strike, seconds.
   */
  last: number;

  /**
   * The first toe-off, seconds: a standing start's initiation
   * (`WALK_PACE_FIRST`), or, for a gait entered in stride (`IProps.stride`), a
   * period less a swing less the time the standing foot has stood, so the foot
   * in the air lands one period after the standing foot's stance began.
   */
  first: number;

  /**
   * How far ahead of the pelvis a landing footprint lies, steps.
   */
  front: number;

  /**
   * The cruising step, metres.
   */
  stride: number;

  /**
   * How far along its path the pelvis is.
   * Parameter t: The instant.
   * Returns: Metres from the start, the whole distance from the last heel
   * strike on.
   */
  progress(t: number): number;
}
