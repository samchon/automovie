import type {
  IAutoMovieDialogueMouthTrack,
  IAutoMovieMixFilmSound,
} from "@automovie/interface";

/**
 * The admitted lines and the mouth track handed to the subject.
 */
export interface ISpeech {
  /**
   * The adopted lines, admitted on the film clock.
   */
  lines: IAutoMovieMixFilmSound.ILine[];

  /**
   * The mouth track handed to the subject.
   */
  track: IAutoMovieDialogueMouthTrack;
}
