import { AutoMovieIngestAudio } from "@automovie/exchange";
import type { AutoMovieFilmSound } from "@automovie/film";
import type {
  IAutoMovieMixFilmSound,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import { filmSoundFinding } from "./filmSoundFinding";
import { readFilmSoundAsset } from "./readFilmSoundAsset";

/**
 * Read a dialogue line's recording and receipt, and decode it at the given rate.
 *
 * A recording that differs from its receipt is still read, and each difference is an error
 * beside it. The value is null for a missing file and for one without a sound to read.
 *
 * @param second Time in seconds at which the line starts in the film, for findings.
 */
export async function readFilmLine(
  read: IAutoMovieMixFilmSound.IProps["read"],
  { line, path }: AutoMovieFilmSound.IRecordingList.ILine,
  sampleRate: number,
  second: number,
): Promise<IAutoMovieResult<
  AutoMovieFilmSound.IRecordings.ILine,
  IAutoMovieVideoEncodingError,
  AutoMovieFilmSound.IRecordings.ILine | null
>> {
  const pcm: Awaited<ReturnType<typeof readFilmSoundAsset>> =
    await readFilmSoundAsset(read, line.pcm, `${path}.pcm`);
  if (!pcm.success) return pcm;
  const receipt: Awaited<ReturnType<typeof readFilmSoundAsset>> =
    await readFilmSoundAsset(read, line.receipt, `${path}.receipt`);
  if (!receipt.success) return receipt;
  let admitted: AutoMovieIngestAudio.IAdmission;
  try {
    admitted = AutoMovieIngestAudio.admitReceipt({
      line,
      pcmPath: line.pcm,
      pcm: pcm.value,
      receiptPath: line.receipt,
      receipt: receipt.value,
      sampleRate,
    });
  } catch (cause: unknown) {
    return {
      success: false,
      value: null,
      errors: [
        filmSoundFinding(
          path,
          cause,
          "A receipt and PCM recording matching the dialogue line.",
          cause instanceof Error ? cause.message : String(cause),
          "Restore the recorded PCM and its original receipt.",
          second,
        ),
      ],
    };
  }
  const value: AutoMovieFilmSound.IRecordings.ILine = {
    receipt: admitted.receipt,
    samples: admitted.audio.samples,
  };
  // The line is heard, and what its files state otherwise is told beside it.
  const errors: IAutoMovieVideoEncodingError[] = (
    [["receipt", admitted.findings], ["pcm", admitted.audio.findings]] as const
  ).flatMap(([field, findings]): IAutoMovieVideoEncodingError[] =>
    (findings ?? []).map((finding): IAutoMovieVideoEncodingError =>
      filmSoundFinding(
        `${path}.${field}`,
        finding.path,
        "A receipt and a recording that agree with the dialogue line.",
        `Film sound line "${line.id}", ${finding.path}: ${finding.reason}`,
        "Restore the recorded PCM and its original receipt.",
        second,
      )),
  );
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}
