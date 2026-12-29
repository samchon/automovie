import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieMixFilmSound,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import { mixFilmPcm } from "./mixFilmPcm";
import { writeWave } from "./writeWave";

/**
 * Read the recordings of a film's sound list through the host, have the film mix them, and
 * store the master as a 48 kHz WAVE file, with one channel for each loudspeaker of the
 * list's layout.
 *
 * Each file is read once, one after another. A line, cue or event that repeats an id or
 * lacks its recording is left out, and an error beside the mix names it.
 *
 * @param props The sound list, film clock, reader and optional loudness.
 * @returns The WAVE bytes and digest, plan, analysis, loudness and lines.
 */
export async function mixFilmSound(
  props: IAutoMovieMixFilmSound.IProps,
  onDecode?: (assetPath: string) => void,
): Promise<IAutoMovieResult<
  IAutoMovieMixFilmSound.IResult,
  IAutoMovieVideoEncodingError | IAutoMovieConstraintError,
  IAutoMovieMixFilmSound.IResult
>> {
  const mixed = await mixFilmPcm(props, onDecode);
  const { pcm, plan, analysis, loudness, lines: adopted } = mixed.value;
  const wav: Uint8Array = writeWave(
    Array.from({ length: plan.channels }, (_, channel) => ({
      samples: pcm,
      first: channel,
      step: plan.channels,
    })),
    pcm.length / plan.channels,
    plan.sampleRate,
    props.samples,
  );
  return {
    ...mixed,
    value: {
      wav,
      sha256: AutoMovieGeometryPicture.digestAutoMovieBytes(wav),
      plan,
      analysis,
      loudness,
      lines: adopted,
    },
  };
}
