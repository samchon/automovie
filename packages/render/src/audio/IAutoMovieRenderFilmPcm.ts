import type { IAutoMovieMixFilmSound } from "@automovie/interface";

/** Mixed soundtrack float PCM samples and metadata without WAVE serialization or hashing. */
export interface IAutoMovieRenderFilmPcm
  extends Omit<IAutoMovieMixFilmSound.IResult, "wav" | "sha256"> {
  /** Interleaved float32 PCM samples across `channels` at `sampleRate` Hz. */
  readonly pcm: Float32Array;

  /** Sample rate in Hz (matches `plan.sampleRate`). */
  readonly sampleRate: number;

  /** Interleaved channel count (matches `plan.channels`). */
  readonly channels: number;
}
