/** A pose through which a way goes without a rate of its own. */
export interface IWayKey {
  readonly second: number;
  /** How far each freedom leaves its way there, radians or metres. */
  readonly departures: Float64Array;
}
