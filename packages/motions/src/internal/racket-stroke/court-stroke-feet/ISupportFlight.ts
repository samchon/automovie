/**
 * The record of `ISupportFlight`'s site.
 */
export type ISupportFlight = {
  /**
   * Whether the profile calls for flight.
   */
  enabled: boolean;

  /**
   * Local second of liftoff.
   */
  takeoff: number;

  /**
   * Local second of touchdown.
   */
  landing: number;

  /**
   * Whether the given action-local second is strictly inside flight.
   */
  airborne: (t: number) => boolean;

  /**
   * Current flight height in metres, zero outside flight.
   */
  lift: (t: number) => number;
};
