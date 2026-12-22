import type { IAutoMovieProjectileState } from "@automovie/interface";

/** One stage of a descent, read from its own start in place and time. */
export interface IAirDescentStage {
  readonly seconds: number;
  /** Whether the body reaches its drop before the stage's time runs out. */
  readonly landed: boolean;
  readonly at: (second: number) => IAutoMovieProjectileState;
}
