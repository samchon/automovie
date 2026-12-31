/** Endpoint rates of a cubic step in world axes with its actual seconds. */
export interface ILooseMotion {
  readonly initial: Float64Array;
  readonly final: Float64Array;
  readonly start: number;
  readonly end: number;
}
