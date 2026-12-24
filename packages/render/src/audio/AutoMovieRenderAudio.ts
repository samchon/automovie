import type {
  IAutoMovieConstraintError,
  IAutoMovieDialogueLipSync,
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieDrawnMouth,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionSoundPlan,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import { admitFilmDialogue } from "../internal/dialogue-audio/admitFilmDialogue";
import { encodeWave } from "../internal/dialogue-audio/encodeWave";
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
   *
   * @param props The film sound, clock, frame count and file reader.
   * @returns Admitted lines in list order, with speech spans and samples.
   */
  public static admitDialogue(
    props: Pick<
      IAutoMovieMixFilmSound.IProps,
      "sound" | "frameRate" | "totalFrames" | "read"
    >,
  ): Promise<
    IAutoMovieResult<
      IAutoMovieMixFilmSound.ILine[],
      IAutoMovieVideoEncodingError,
      IAutoMovieMixFilmSound.ILine[] | null
    >
  > {
    return admitFilmDialogue(props);
  }

  /**
   * Encode stereo PCM16 WAVE with a 44-byte header.
   *
   * Supply nonempty equal-length channels with samples in [-1, 1] and a
   * positive integer sample rate. The stereo byte rate and data must fit RIFF.
   *
   * @param left Left channel.
   * @param right Right channel.
   * @param sampleRate Samples per second.
   * @returns Canonical 44-byte-header RIFF/WAVE bytes.
   * @throws {Error} When channel lengths are empty, unequal or exceed the RIFF
   *   limit, the rate is nonpositive, or a sample magnitude exceeds one.
   */
  public static encodeWavPcm16(
    left: Float32Array,
    right: Float32Array,
    sampleRate: number,
  ): Uint8Array {
    return encodeWave([left, right], sampleRate);
  }

  /**
   * Mix and master 48 kHz PCM16 through the supplied host, for the loudspeakers
   * of the sound list's layout or a stereo pair.
   *
   * Sound events already lowered onto the film clock join the plan as given.
   * A repeated id or a missing file leaves its line, cue or event out, and an
   * error beside the mix names it.
   *
   * @param props The sound list, film clock, reader, optional loudness and
   *   optional sound events.
   * @returns The WAVE bytes and digest, plan, analysis, loudness and lines.
   */
  public static mixFilmSound(
    props: IAutoMovieMixFilmSound.IProps,
  ): Promise<
    IAutoMovieResult<
      IAutoMovieMixFilmSound.IResult,
      IAutoMovieVideoEncodingError | IAutoMovieConstraintError,
      | IAutoMovieMixFilmSound.IResult
      | Pick<IAutoMovieMixFilmSound.IResult, "lines">
      | null
    >
  > {
    return mixFilmSound(props);
  }

  /**
   * Plan mouth motion for every actor bound to the speaker of a line.
   *
   * Actors that share a speaker, such as a choir, move alike.
   * Include the envelope jaw and visemes when phonemes are available.
   *
   * @param props The admitted lines, speaker bindings and admission frame rate.
   * @returns The film's dialogue mouth track.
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
   *
   * @param props The adopted lines, handed mouth track, film plan and drawn
   *   frame mouths.
   * @returns One measurement entry per line and actor in list order, and one
   *   without an actor for a line nobody is bound to.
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
     * The film's speaker-to-actor bindings; a line moves the mouth of every
     * actor its speaker binds to.
     */
    speakers: readonly IAutoMovieDialogueSpeakerBinding[];

    /** The frame rate the lines were admitted on. */
    frameRate: IAutoMovieProductionFrameRate;
  }
}
