import type { AutoMovieGeometrySkinKeys } from "@automovie/geometry";

/** What decides which poses of a motion become keys of a skin. */
export interface ISkinKeyChoice {
  /** The text of the program that chooses. */
  readonly program: string;

  /** The largest miss that needs no key: metres, or with `limits` a share of them. */
  readonly tolerance: number;

  /** Metres that each vertex may miss. Absent, all of them may miss the same. */
  readonly limits?: Float64Array;

  /** The numbers that the choice compares, one list per pose. */
  readonly poses: readonly Float64Array[];

  /** The request of a pose, or of a fraction of the way to the next. */
  readonly requestOf: (pose: number) => AutoMovieGeometrySkinKeys.IRequest;
}
