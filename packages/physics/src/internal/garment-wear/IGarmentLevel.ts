import type { IAutoMovieVector3 } from "@automovie/interface";

/** A level at which something keeps a particle of a cloth, while it is free to slide along that level. */
export interface IGarmentLevel {
  /** Particle of the cloth. */
  readonly particle: number;

  /** Metres from the world's origin to the level, along `up`. */
  readonly height: number;

  /** Unit direction square to the level. Absent: the world's `+Y`. */
  readonly up?: IAutoMovieVector3;
}
