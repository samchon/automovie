import type { IAutoMovieScheduleCue } from "@automovie/interface";

/**
 * A cue a placed action gives.
 */
export interface IGiven {
  /** The subject it is given to. */
  subject: string;

  /** The cue, in film seconds. */
  cue: IAutoMovieScheduleCue;
}
