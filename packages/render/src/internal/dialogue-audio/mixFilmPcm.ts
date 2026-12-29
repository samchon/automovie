import { AutoMovieIngestAudio } from "@automovie/exchange";
import { AutoMovieFilmSound } from "@automovie/film";
import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieMixFilmSound,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import type { IAutoMovieRenderFilmPcm } from "../../audio/IAutoMovieRenderFilmPcm";
import { filmSoundFinding } from "./filmSoundFinding";

/**
 * Read the recordings of a film's sound list through the host and have the film
 * mix them into interleaved float32 PCM, skipping WAVE encoding and SHA-256
 * hashing for callers that play the mix directly.
 *
 * Each distinct source path is read once per mix across dialogue lines, receipts,
 * cues and events, decoded once per shared WAVE recording at the mix rate, and
 * raw file bytes are released immediately after their last reader finishes.
 *
 * @param props The sound list, film clock, reader and optional loudness.
 * @returns The interleaved float PCM, sample rate, channel count, plan,
 *   analysis, loudness and lines.
 */
export async function mixFilmPcm(
  props: IAutoMovieMixFilmSound.IProps,
  onDecode?: (assetPath: string) => void,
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

  // Count how many readers will touch each distinct file path so raw buffers
  // are released immediately after their final reader settles.
  const remaining: Map<string, number> = new Map();
  function countUse(assetPath: string): void {
    remaining.set(assetPath, (remaining.get(assetPath) ?? 0) + 1);
  }
  for (const { line } of needed.lines) {
    countUse(line.pcm);
    countUse(line.receipt);
  }
  const assetPaths: Set<string> = new Set(
    needed.assets.map(({ asset }): string => asset),
  );
  for (const { asset } of needed.assets) countUse(asset);

  type IRawOutcome =
    | { readonly ok: true; readonly bytes: Uint8Array }
    | { readonly ok: false; readonly cause: unknown };
  const rawCache: Map<string, IRawOutcome> = new Map();

  async function readOnce(assetPath: string): Promise<IRawOutcome> {
    const cached: IRawOutcome | undefined = rawCache.get(assetPath);
    if (cached !== undefined) return cached;
    let outcome: IRawOutcome;
    try {
      outcome = { ok: true, bytes: await props.read(assetPath) };
    } catch (cause: unknown) {
      outcome = { ok: false, cause };
    }
    rawCache.set(assetPath, outcome);
    return outcome;
  }

  function releaseRaw(assetPath: string): void {
    const left: number = (remaining.get(assetPath) ?? 0) - 1;
    if (left <= 0) {
      remaining.delete(assetPath);
      rawCache.delete(assetPath);
    } else {
      remaining.set(assetPath, left);
    }
  }

  function missingAsset(
    assetPath: string,
    fieldPath: string,
    cause: unknown,
  ): IAutoMovieResult.IFailure<null, IAutoMovieVideoEncodingError> {
    const error: Error = new Error(`Film sound cannot read "${assetPath}".`, {
      cause,
    });
    return {
      success: false,
      value: null,
      errors: [
        filmSoundFinding(
          fieldPath,
          error,
          "The audio asset referenced by the authored sound list.",
          error.message,
          "Restore or correct the referenced asset before drawing the film.",
        ),
      ],
    };
  }

  type IDecodedAudio =
    | {
        readonly ok: true;
        readonly prepared: AutoMovieIngestAudio.IPreparedAudio;
        readonly rawDigest?: string;
      }
    | { readonly ok: false; readonly rawDigest?: string; readonly cause: unknown };
  const decodedAudio: Map<string, IDecodedAudio> = new Map();
  const parsedReceipts: Map<
    string,
    ReturnType<typeof AutoMovieIngestAudio.prepareReceiptJson>
  > = new Map();

  function decodeOnce(assetPath: string, bytes: Uint8Array): IDecodedAudio {
    const cached: IDecodedAudio | undefined = decodedAudio.get(assetPath);
    if (cached !== undefined) return cached;
    const rawDigest: string | undefined = assetPaths.has(assetPath)
      ? AutoMovieGeometryPicture.digestAutoMovieBytes(bytes)
      : undefined;
    let outcome: IDecodedAudio;
    try {
      onDecode?.(assetPath);
      outcome = {
        ok: true,
        prepared: AutoMovieIngestAudio.prepareAudio({
          path: assetPath,
          bytes,
          sampleRate: needed.sampleRate,
        }),
        ...(rawDigest === undefined ? {} : { rawDigest }),
      };
    } catch (cause: unknown) {
      outcome = {
        ok: false,
        ...(rawDigest === undefined ? {} : { rawDigest }),
        cause,
      };
    }
    decodedAudio.set(assetPath, outcome);
    return outcome;
  }

  const lines: Map<
    string,
    IAutoMovieResult<
      AutoMovieFilmSound.IRecordings.ILine,
      IAutoMovieVideoEncodingError,
      AutoMovieFilmSound.IRecordings.ILine | null
    >
  > = new Map();

  for (const entry of needed.lines) {
    const { line, path } = entry;
    const second: number = line.startFrame / fps;
    const pcmRaw: IRawOutcome = await readOnce(line.pcm);
    if (!pcmRaw.ok) {
      releaseRaw(line.pcm);
      releaseRaw(line.receipt);
      lines.set(line.id, missingAsset(line.pcm, `${path}.pcm`, pcmRaw.cause));
      continue;
    }
    const receiptRaw: IRawOutcome = await readOnce(line.receipt);
    if (!receiptRaw.ok) {
      releaseRaw(line.pcm);
      releaseRaw(line.receipt);
      lines.set(
        line.id,
        missingAsset(line.receipt, `${path}.receipt`, receiptRaw.cause),
      );
      continue;
    }
    const audio: IDecodedAudio = decodeOnce(line.pcm, pcmRaw.bytes);
    let parsedReceipt = parsedReceipts.get(line.receipt);
    if (parsedReceipt === undefined) {
      parsedReceipt = AutoMovieIngestAudio.prepareReceiptJson(receiptRaw.bytes);
      parsedReceipts.set(line.receipt, parsedReceipt);
    }
    releaseRaw(line.pcm);
    releaseRaw(line.receipt);

    if (!audio.ok) {
      lines.set(line.id, {
        success: false,
        value: null,
        errors: [
          filmSoundFinding(
            path,
            audio.cause,
            "A receipt and PCM recording matching the dialogue line.",
            audio.cause instanceof Error
              ? audio.cause.message
              : String(audio.cause),
            "Restore the recorded PCM and its original receipt.",
            second,
          ),
        ],
      });
      continue;
    }
    const admitted: AutoMovieIngestAudio.IAdmission =
      AutoMovieIngestAudio.admitPreparedReceipt({
        line,
        prepared: audio.prepared,
        parsedReceipt,
      });
    const value: AutoMovieFilmSound.IRecordings.ILine = {
      receipt: admitted.receipt,
      samples: admitted.audio.samples,
    };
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
    lines.set(
      line.id,
      errors.length === 0
        ? { success: true, value }
        : { success: false, value, errors },
    );
  }

  const assets: Map<
    string,
    IAutoMovieResult<
      AutoMovieFilmSound.IRecordings.IAsset,
      IAutoMovieVideoEncodingError,
      AutoMovieFilmSound.IRecordings.IAsset | null
    >
  > = new Map();

  for (const { asset, path } of needed.assets) {
    let audio: IDecodedAudio | undefined = decodedAudio.get(asset);
    if (audio === undefined) {
      const raw: IRawOutcome = await readOnce(asset);
      if (!raw.ok) {
        releaseRaw(asset);
        assets.set(asset, missingAsset(asset, path, raw.cause));
        continue;
      }
      audio = decodeOnce(asset, raw.bytes);
    }
    releaseRaw(asset);
    if (!audio.ok) {
      assets.set(asset, {
        success: false,
        value: { digest: audio.rawDigest ?? "", samples: null },
        errors: [
          filmSoundFinding(
            path,
            audio.cause,
            "A supported PCM or WAVE asset.",
            audio.cause instanceof Error
              ? audio.cause.message
              : String(audio.cause),
            "Replace the asset with a supported decoded recording.",
          ),
        ],
      });
      continue;
    }
    const value: AutoMovieFilmSound.IRecordings.IAsset = {
      digest: audio.rawDigest ?? "",
      samples: audio.prepared.audio.samples,
    };
    const errors: IAutoMovieVideoEncodingError[] = (
      audio.prepared.audio.findings ?? []
    ).map(
      (finding): IAutoMovieVideoEncodingError =>
        filmSoundFinding(
          path,
          finding.path,
          "A sound file that agrees with itself.",
          `"${asset}", ${finding.path}: ${finding.reason}`,
          "Write the sound file again with a tool that keeps to the format.",
        ),
    );
    assets.set(
      asset,
      errors.length === 0
        ? { success: true, value }
        : { success: false, value, errors },
    );
  }

  rawCache.clear();
  decodedAudio.clear();
  parsedReceipts.clear();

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
