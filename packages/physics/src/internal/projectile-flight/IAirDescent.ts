import type { IAutoMovieProjectileState } from "@automovie/interface";

/** A solved descent through still air, read by seconds since the exit. */
export interface IAirDescent {
  /** Seconds from the exit to the landing. */
  readonly seconds: number;

  /** Second at which the canopy starts to inflate; absent without a canopy. */
  readonly open?: number;

  /** Second at which the canopy is full; absent when the body lands before it. */
  readonly full?: number;

  /** Position from the exit in metres and velocity in m/s. */
  at(second: number): IAutoMovieProjectileState;
}
