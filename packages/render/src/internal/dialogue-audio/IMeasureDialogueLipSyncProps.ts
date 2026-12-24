import type {
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

/** What measuring lip sync reads. */
export interface IMeasureDialogueLipSyncProps {
  /** The adopted lines with their receipts and 48 kHz samples. */
  lines: readonly IAutoMovieMixFilmSound.ILine[];

  /** The film's speaker-to-actor bindings. */
  speakers: readonly IAutoMovieDialogueSpeakerBinding[];

  /** The film clock at 48 kHz and its frame count. */
  plan: Pick<
    IAutoMovieProductionSoundPlan,
    "fps" | "frameRate" | "sampleRate" | "totalFrames"
  >;

  /**
   * How far the actor of each binding stood in its open sound at each output frame, by
   * frame index, as `IAutoMovieDrawnPass.voices`.
   */
  drawn: readonly (readonly (number | null)[] | undefined)[];
}
