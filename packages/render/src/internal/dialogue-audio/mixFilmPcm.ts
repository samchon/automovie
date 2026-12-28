import { AutoMovieFilmSound } from "@automovie/film";
import type {
  IAutoMovieConstraintError,
  IAutoMovieMixFilmSound,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import type { IAutoMovieRenderFilmPcm } from "../../audio/IAutoMovieRenderFilmPcm";
import { readFilmAsset } from "./readFilmAsset";
import { readFilmLine } from "./readFilmLine";

/**
 * Read the recordings of a film's sound list through the host and have the film
 * mix them into interleaved float32 PCM, skipping WAVE encoding and SHA-256
 * hashing for callers that play the mix directly.
 *
 * Each file is read once, one after another. A line, cue or event that repeats
 * an id or lacks its recording is left out, and an error beside the mix names it.
 *
 * @param props The sound list, film clock, reader and optional loudness.
 * @returns The interleaved float PCM, sample rate, channel count, plan,
 *   analysis, loudness and lines.
 */
export async function mixFilmPcm(
  props: IAutoMovieMixFilmSound.IProps,
): Promise<
  IAutoMovieResult<
    IAutoMovieRenderFilmPcm,
    IAutoMovieVideoEncodingError | IAutoMovieConstraintError,
    IAutoMovieRenderFilmPcm
  >
> {
  const needed: AutoMovieFilmSound.IRecordingList =
    AutoMovieFilmSound.listRecordings(props);
  const fps: number = props.frameRate.numerator / props.frameRate.denominator;
  const lines: Map<string, Awaited<ReturnType<typeof readFilmLine>>> = new Map();
  for (const entry of needed.lines)
    lines.set(
      entry.line.id,
      await readFilmLine(
        props.read,
        entry,
        needed.sampleRate,
        entry.line.startFrame / fps,
      ),
    );
  const assets: Map<string, Awaited<ReturnType<typeof readFilmAsset>>> = new Map();
  for (const entry of needed.assets)
    assets.set(
      entry.asset,
      await readFilmAsset(props.read, entry, needed.sampleRate),
    );

  const mixed: ReturnType<typeof AutoMovieFilmSound.mixFilm> =
    AutoMovieFilmSound.mixFilm({ ...props, recordings: { lines, assets } });
  const { pcm, plan, analysis, loudness, lines: adopted }: AutoMovieFilmSound.IMixedFilm =
    mixed.value;
  return {
    ...mixed,
    value: {
      pcm,
      sampleRate: plan.sampleRate,
      channels: plan.channels,
      plan,
      analysis,
      loudness,
      lines: adopted,
    },
  };
}
