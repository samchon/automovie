import type {
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

/** What planning dialogue mouths reads. */
export interface IPlanDialogueMouthsProps {
  /**
   * The admitted lines, from `admitFilmDialogue`.
   */
  lines: readonly IAutoMovieMixFilmSound.ILine[];

  /**
   * The film's speaker-to-actor bindings.
   */
  speakers: readonly IAutoMovieDialogueSpeakerBinding[];

  /**
   * The film's exact frame rate the lines were admitted on.
   */
  frameRate: IAutoMovieProductionFrameRate;
}
