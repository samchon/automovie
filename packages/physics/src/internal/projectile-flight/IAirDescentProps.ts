import type { IAutoMovieVector3 } from "@automovie/interface";

/** A body leaving a height in still air, with the canopy that slows it. */
export interface IAirDescentProps {
  /** Velocity at the exit, m/s, +Y up. */
  readonly velocity: IAutoMovieVector3;

  /** Metres from the exit down to the landing, positive. */
  readonly drop: number;

  /** Falling mass, kg, positive. */
  readonly mass: number;

  /** The body's own drag area `Cd A`, m²; 0 without drag. */
  readonly area: number;

  /** The canopy; none when absent. */
  readonly canopy?: {
    /** Metres above the landing at which it opens; more than 0 and less than `drop`. */
    readonly height: number;

    /** Its inflated drag area `Cd A`, m², positive. */
    readonly drag: number;

    /** Seconds to inflate, positive. */
    readonly inflation: number;
  };
}
