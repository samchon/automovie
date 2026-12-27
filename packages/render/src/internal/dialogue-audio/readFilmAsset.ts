import { AutoMovieIngestAudio } from "@automovie/exchange";
import type { AutoMovieFilmSound } from "@automovie/film";
import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  IAutoMovieMixFilmSound,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import { filmSoundFinding } from "./filmSoundFinding";
import { readFilmSoundAsset } from "./readFilmSoundAsset";

/**
 * Read and digest the recording of a cue or event, and decode it at the given rate.
 *
 * A file that contradicts itself is still read, and each contradiction is an error beside it.
 * The value is null for a missing file, and its samples for one without a sound to read.
 */
export async function readFilmAsset(
  read: IAutoMovieMixFilmSound.IProps["read"],
  { asset, path }: AutoMovieFilmSound.IRecordingList.IAsset,
  sampleRate: number,
): Promise<IAutoMovieResult<
  AutoMovieFilmSound.IRecordings.IAsset,
  IAutoMovieVideoEncodingError,
  AutoMovieFilmSound.IRecordings.IAsset | null
>> {
  const supplied: Awaited<ReturnType<typeof readFilmSoundAsset>> =
    await readFilmSoundAsset(read, asset, path);
  if (!supplied.success) return supplied;
  const digest: string = AutoMovieGeometryPicture.digestAutoMovieBytes(
    supplied.value,
  );
  let decoded: AutoMovieIngestAudio.IAsset;
  try {
    decoded = AutoMovieIngestAudio.decodeAsset({
      path: asset,
      bytes: supplied.value,
      sampleRate,
    });
  } catch (cause: unknown) {
    return {
      success: false,
      value: { digest, samples: null },
      errors: [
        filmSoundFinding(
          path,
          cause,
          "A supported PCM or WAVE asset.",
          cause instanceof Error ? cause.message : String(cause),
          "Replace the asset with a supported decoded recording.",
        ),
      ],
    };
  }
  const value: AutoMovieFilmSound.IRecordings.IAsset = {
    digest,
    samples: decoded.samples,
  };
  const errors: IAutoMovieVideoEncodingError[] = (decoded.findings ?? []).map(
    (finding): IAutoMovieVideoEncodingError =>
      filmSoundFinding(
        path,
        finding.path,
        "A sound file that agrees with itself.",
        `"${asset}", ${finding.path}: ${finding.reason}`,
        "Write the sound file again with a tool that keeps to the format.",
      ),
  );
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}
