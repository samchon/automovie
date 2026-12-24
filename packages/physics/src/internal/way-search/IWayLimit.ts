/** The instant at which a freedom leaves its room furthest, in a run of such instants. */
export interface IWayLimit {
  readonly freedom: number;
  /** 1 at the lower bound, -1 at the upper one. */
  readonly side: 1 | -1;
  /** Share of the interval. */
  readonly share: number;
  /** Radians or metres inside the bound, below 0. */
  readonly excess: number;
}
