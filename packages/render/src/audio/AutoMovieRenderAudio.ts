import type {
  IAutoMovieConstraintError,
  IAutoMovieMixFilmSound,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import { encodeWave } from "../internal/dialogue-audio/encodeWave";
import { mixFilmPcm } from "../internal/dialogue-audio/mixFilmPcm";
import { mixFilmSound } from "../internal/dialogue-audio/mixFilmSound";
import type { IAutoMovieRenderFilmPcm } from "./IAutoMovieRenderFilmPcm";

/** Read a film's recordings and store its soundtrack. */
export class AutoMovieRenderAudio {
  private constructor() {}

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
   * Store the soundtrack that `AutoMovieFilmSound.mixFilm` makes of the recordings
   * read through the supplied host, as 48 kHz PCM16 or float WAVE for the loudspeakers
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
   * Mix a film's recordings into interleaved float32 PCM without encoding WAVE
   * bytes or computing a SHA-256 digest, for interactive playback hosts.
   *
   * @param props The sound list, film clock, reader, optional loudness and
   *   optional sound events.
   * @returns Interleaved float32 PCM, sample rate, channel count, plan,
   *   analysis, loudness and lines.
   */
  public static mixFilmPcm(
    props: IAutoMovieMixFilmSound.IProps,
  ): Promise<
    IAutoMovieResult<
      IAutoMovieRenderFilmPcm,
      IAutoMovieVideoEncodingError | IAutoMovieConstraintError,
      IAutoMovieRenderFilmPcm
    >
  > {
    return mixFilmPcm(props);
  }
}
