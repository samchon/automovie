/** A refined extremum of the difference between neighbouring scales. */
export interface IRecoveryScaleExtremum {
  /** Position in samples of the octave. */
  readonly x: number;
  readonly y: number;
  /** Real-valued layer of the octave. */
  readonly layer: number;
  /** Magnitude of the difference at the refined place, in grey from 0 to 1. */
  readonly contrast: number;
}
