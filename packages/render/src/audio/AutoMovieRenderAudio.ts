import type {
  IAutoMovieDialogueLipSync,
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieDrawnMouth,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

import { admitFilmDialogue } from "../internal/dialogue-audio/admitFilmDialogue";
import { encodeWavPcm16 } from "../internal/dialogue-audio/encodeWavPcm16";
import { measureDialogueLipSync } from "../internal/dialogue-audio/measureDialogueLipSync";
import { mixFilmSound } from "../internal/dialogue-audio/mixFilmSound";
import { planDialogueMouths } from "../internal/dialogue-audio/planDialogueMouths";

/** Admit, plan and encode a film's soundtrack. */
export class AutoMovieRenderAudio {
  private constructor() {}

  /**
   * Admit film dialogue in list order on the film clock.
   *
   * Read through the supplied host and decode at 48 kHz. Refuse repeated line
   * ids and speech extending past the film.
   */
  public static admitDialogue(
    props: Pick<
      IAutoMovieMixFilmSound.IProps,
      "sound" | "frameRate" | "totalFrames" | "read"
    >,
  ): Promise<IAutoMovieMixFilmSound.ILine[]> {
    return admitFilmDialogue(props);
  }

  /**
   * Encode stereo PCM16 WAVE with a 44-byte header.
   *
   * Supply nonempty equal-length channels with samples in [-1, 1] and a
   * positive integer sample rate. The stereo byte rate and data must fit RIFF.
   */
  public static encodeWavPcm16(
    left: Float32Array,
    right: Float32Array,
    sampleRate: number,
  ): Uint8Array {
    return encodeWavPcm16(left, right, sampleRate);
  }

  /**
   * Mix and master 48 kHz stereo PCM16 through the supplied host.
   *
   * Refuse duplicate ids within the cue or dialogue list, missing files and
   * invalid sound plans.
   */
  public static mixFilmSound(
    props: IAutoMovieMixFilmSound.IProps,
  ): Promise<IAutoMovieMixFilmSound.IResult> {
    return mixFilmSound(props);
  }

  /**
   * Plan mouth motion for lines bound to exactly one actor.
   *
   * Include the envelope jaw and visemes when phonemes are available.
   */
  public static planDialogueMouths(
    props: AutoMovieRenderAudio.IPlanDialogueMouthsProps,
  ): IAutoMovieDialogueMouthTrack {
    return planDialogueMouths(props);
  }

  /**
   * Measure lip-sync in line order from mouth readings on drawn frames.
   *
   * Compare the viseme jaw with speech levels in a window widened by
   * `ceil(0.25 * fps)` frames on each side. Report separately
   * when a speaker is unbound, only an envelope jaw is available, or its
   * mouth was not drawn.
   */
  public static measureDialogueLipSync(
    props: AutoMovieRenderAudio.IMeasureDialogueLipSyncProps,
  ): IAutoMovieDialogueLipSync[] {
    return measureDialogueLipSync(props);
  }
}

/** Props for measuring the adopted dialogue's drawn lip-sync. */
export namespace AutoMovieRenderAudio {
  /** Inputs for measuring the drawn lip-sync of adopted dialogue. */
  export interface IMeasureDialogueLipSyncProps {
    /** The adopted lines with receipts and 48 kHz samples. */
    lines: readonly IAutoMovieMixFilmSound.ILine[];

    /** The mouth track handed to the subject. */
    track: IAutoMovieDialogueMouthTrack;

    /** The 48 kHz film clock and its frame count. */
    plan: Pick<
      IAutoMovieProductionSoundPlan,
      "fps" | "frameRate" | "sampleRate" | "totalFrames"
    >;

    /** Mouths read by the subject at each output frame, absent when none. */
    drawn: readonly (readonly IAutoMovieDrawnMouth[] | undefined)[];
  }

  /** Inputs for planning a film's dialogue mouths. */
  export interface IPlanDialogueMouthsProps {
    /** The admitted dialogue lines. */
    lines: readonly IAutoMovieMixFilmSound.ILine[];

    /**
     * The film's speaker-to-actor bindings; a line moves a mouth only when its
     * speaker binds to exactly one actor.
     */
    speakers: readonly IAutoMovieDialogueSpeakerBinding[];

    /** The frame rate the lines were admitted on. */
    frameRate: IAutoMovieProductionFrameRate;
  }
}
