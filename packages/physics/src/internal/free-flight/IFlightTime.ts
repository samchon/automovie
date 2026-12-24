/** Seconds after the begin of a flight at which its wishes can be met. */
export interface IFlightTime {
  /** The least one. */
  readonly least: number;

  /** The greatest one. */
  readonly most: number;

  /** The one with the slowest begin. */
  readonly prefers: number;

  /** Whether separate later times do too. */
  readonly several: boolean;
}
