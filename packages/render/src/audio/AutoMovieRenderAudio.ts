import type {
  IAutoMovieConstraintError,
  IAutoMovieDialogueLipSync,
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionSoundPlan,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import { admitFilmDialogue } from "../internal/dialogue-audio/admitFilmDialogue";
import { encodeWave } from "../internal/dialogue-audio/encodeWave";
import { measureDialogueLipSync } from "../internal/dialogue-audio/measureDialogueLipSync";
import { mixFilmSound } from "../internal/dialogue-audio/mixFilmSound";

/** Admit, plan and encode a film's soundtrack. */
export class AutoMovieRenderAudio {
  private constructor() {}

  /**
   * Admit film dialogue in list order on the film clock.
   *
   * Read through the supplied host and decode at 48 kHz. A line that repeats an
   * id or cannot be read is left out, and speech past the film is cut there. Each
   * is an error beside the lines that sound.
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
   * Measure lip-sync in line order from the bodies on the drawn frames.
   *
   * Compare how far each speaking body stands in its open sound with the speech levels in a
   * window widened by `ceil(0.25 * fps)` frames on each side. A frame without the body is
   * left out and counted. Report separately when a speaker is unbound, or no drawn play
   * stages its actor with that sound.
   *
   * @param props The adopted lines, bindings, film plan and what was drawn.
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
}
