import type { AutoMovieGeometrySkinKeys } from "@automovie/geometry";

/** What decides which poses of a motion become keys of a skin. */
export interface ISkinKeyChoice {
  /** The text of the program that chooses. */
  readonly program: string;

  /** The largest distance from the line between two keys that needs no key, metres. */
  readonly tolerance: number;

  /** The numbers that the choice compares, one list per pose. */
  readonly poses: readonly Float64Array[];

  /** The request of a pose, or of a fraction of the way to the next. */
  readonly requestOf: (pose: number) => AutoMovieGeometrySkinKeys.IRequest;
}
