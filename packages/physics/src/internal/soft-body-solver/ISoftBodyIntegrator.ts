import type {
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyObserver,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";

import type { ISoftBodyCheckpoint } from "./ISoftBodyCheckpoint";

/** A run of the shared fixed-step integrator. */
export interface ISoftBodyIntegrator {
  readonly step: number;
  read(): IAutoMovieSoftBodyState;
  advance(
    boundary: IAutoMovieSoftBodyBoundarySample | null,
    observer: IAutoMovieSoftBodyObserver | null,
  ): void;

  /** Copy the current state, into a dropped one's storage where given. */
  save(into: ISoftBodyCheckpoint | undefined): ISoftBodyCheckpoint;

  /** Take back a state this run saved at a step. */
  load(state: ISoftBodyCheckpoint, step: number): void;
}
