import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { garmentBudget } from "../internal/garment-history/garmentBudget";

/** Preflight all concurrently retained physical trajectories before fitting. */
export namespace AutoMoviePhysicsGarmentBudget {
  export interface ITrack {
    readonly particles: number;
    readonly samples: number;
    /** Simultaneously resident subjects, layers or edit generations. */
    readonly copies: number;
  }

  export interface ICost {
    /** Payload bytes for packed Float64 XYZ and a Float64 time per frame. */
    readonly bytes: number;
    /** Physical particle observations across all frames. */
    readonly observations: number;
  }

  /** Excludes object headers, borrowed topology and transient solver storage. */
  export function check(
    tracks: readonly ITrack[],
    limit: ICost,
  ): IAutoMovieResult<ICost, IAutoMovieGeometryError, null> {
    return garmentBudget(tracks, limit);
  }
}
