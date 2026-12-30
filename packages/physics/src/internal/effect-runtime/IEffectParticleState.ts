import type { IAutoMovieVector3 } from "@automovie/interface";

/** What one particle of a stream is at a second. */
export interface IEffectParticleState {
  /** Seconds since its birth. */
  age: number;

  /** Its drawn lifetime, seconds. */
  lifetime: number;

  /** Its place at birth, world metres. */
  initial: IAutoMovieVector3;

  /** Its velocity at birth, metres per second. */
  velocity: IAutoMovieVector3;

  /** Seconds from its birth to its landing; infinite without one. */
  landing: number;

  /** Whether it lies on the floor. */
  settled: boolean;
}
