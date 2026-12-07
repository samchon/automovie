import type {
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDrawnMouth,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

/** What measuring lip sync reads. */
export interface IMeasureDialogueLipSyncProps {
  /**
   * The adopted lines with their receipts and 48 kHz samples.
   */
  lines: readonly IAutoMovieMixFilmSound.ILine[];

  /**
   * The mouth track the subject was handed.
   */
  track: IAutoMovieDialogueMouthTrack;

  /**
   * The film clock at 48 kHz and its frame count.
   */
  plan: Pick<
    IAutoMovieProductionSoundPlan,
    "fps" | "frameRate" | "sampleRate" | "totalFrames"
  >;

  /**
   * The mouths the subject read at each output frame, by frame index; absent
   * where it read none.
   */
  drawn: readonly (readonly IAutoMovieDrawnMouth[] | undefined)[];
}
