import {
  AutoMovieEngineCanonicalJson,
  AutoMovieEnginePicture,
  AutoMovieEngineRandom,
  AutoMovieEngineRenderTarget,
  AutoMovieEngineSound,
} from "@automovie/engine";
import { AutoMovieIngestAudio } from "@automovie/ingest";
import type {
  IAutoMovieFilmSound,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionSoundPlan,
  IAutoMovieRenderedProductionSound,
} from "@automovie/interface";

import { SAMPLE_RATE } from "./SAMPLE_RATE";
import { admitFilmDialogue } from "./admitFilmDialogue";
import { assertUnique } from "./assertUnique";
import { encodeWavPcm16 } from "./encodeWavPcm16";

/**
 * Mix and master dialogue, cues, room tone and the given sound events as
 * 48 kHz stereo PCM16.
 *
 * Use the host reader and default to EBU R 128 for dialogue. Refuse duplicate
 * ids within either list or a master that misses its loudness tolerance.
 *
 * @param props The sound list, film clock, reader and optional loudness.
 * @returns The WAVE bytes and digest, plan, analysis, loudness and lines.
 */
export async function mixFilmSound(
  props: IAutoMovieMixFilmSound.IProps,
): Promise<IAutoMovieMixFilmSound.IResult> {
  const { sound }: IAutoMovieMixFilmSound.IProps = props;
  assertUnique(
    "cue",
    sound.cues.map((cue: IAutoMovieFilmSound.ICue): string => cue.id),
  );
  async function read(path: string): Promise<Uint8Array> {
    try {
      return await props.read(path);
    } catch (cause) {
      throw new Error(`Film sound cannot read "${path}".`, { cause });
    }
  }

  // Lines: admitted against their receipts, decoded at the mix rate and
  // placed over their speech spans.
  const lines: IAutoMovieMixFilmSound.ILine[] = await admitFilmDialogue(props);

  // Cues: each distinct asset read and decoded once, and digested for the
  // plan's identity.
  const assets: Map<string, Float32Array> = new Map();
  const assetDigests: Record<string, string> = {};
  for (const cue of sound.cues) {
    if (assets.has(cue.asset)) continue;
    const bytes: Uint8Array = await read(cue.asset);
    assetDigests[cue.asset] =
      AutoMovieEnginePicture.digestAutoMovieBytes(bytes);
    assets.set(
      cue.asset,
      AutoMovieIngestAudio.decodeAsset({
        path: cue.asset,
        bytes,
        sampleRate: SAMPLE_RATE,
      }).samples,
    );
  }

  const fingerprint: string = AutoMovieEngineRenderTarget.autoMovieRenderDigest(
    AutoMovieEngineCanonicalJson.canonicalize({
      sound,
      lines: lines.map(
        (entry: IAutoMovieMixFilmSound.ILine): string =>
          entry.receipt.pcmDigest,
      ),
      assets: assetDigests,
      ...(props.events === undefined ? {} : { events: props.events }),
    }),
  );
  const clock: Pick<
    IAutoMovieProductionSoundPlan,
    "fps" | "frameRate" | "sampleRate"
  > = {
    fps: props.frameRate.numerator / props.frameRate.denominator,
    frameRate: props.frameRate,
    sampleRate: SAMPLE_RATE,
  };
  const dialogue: IAutoMovieProductionSoundPlan["dialogue"] = lines.map(
    (
      entry: IAutoMovieMixFilmSound.ILine,
    ): IAutoMovieProductionSoundPlan["dialogue"][number] => entry.line,
  );
  const plan: IAutoMovieProductionSoundPlan = {
    version: 1,
    inputFingerprint: fingerprint,
    ...clock,
    totalFrames: props.totalFrames,
    sampleRate: SAMPLE_RATE,
    channels: 2,
    ...(props.events?.propagationProfile === undefined
      ? {}
      : { propagationProfile: props.events.propagationProfile }),
    ...(sound.scoreDucking === undefined
      ? {}
      : { scoreDucking: { ...sound.scoreDucking } }),
    events: [...(props.events?.events ?? [])],
    cues: sound.cues.map(
      (
        cue: IAutoMovieFilmSound.ICue,
      ): IAutoMovieProductionSoundPlan["cues"][number] => ({
        ...cue,
        seed: Number.parseInt(
          AutoMovieEngineRandom.hashFnv1a64(
            AutoMovieEnginePicture.utf8Bytes(`${fingerprint}|cue|${cue.id}`),
          ).slice(8),
          16,
        ),
      }),
    ),
    dialogue,
    ...(sound.roomTone === undefined
      ? {}
      : {
          roomTone: sound.roomTone.map(
            (
              bed: NonNullable<IAutoMovieFilmSound["roomTone"]>[number],
            ): NonNullable<IAutoMovieFilmSound["roomTone"]>[number] => ({
              ...bed,
            }),
          ),
        }),
  };

  // The mix levels each line to the dialogue target; the master stage then
  // meets the integrated target under the true-peak ceiling.
  const rendered: IAutoMovieRenderedProductionSound =
    AutoMovieEngineSound.masterProductionSound({
      plan,
      rendered: AutoMovieEngineSound.renderProductionSound({
        plan,
        dialogue: new Map(
          lines.map(
            (entry: IAutoMovieMixFilmSound.ILine): [string, Float32Array] => [
              entry.receipt.line,
              entry.samples,
            ],
          ),
        ),
        assets,
        ...(props.loudness === undefined ? {} : { loudness: props.loudness }),
      }),
    });
  const frames: number = rendered.pcm.length / 2;
  const left: Float32Array = new Float32Array(frames);
  const right: Float32Array = new Float32Array(frames);
  for (let frame: number = 0; frame < frames; ++frame) {
    left[frame] = rendered.pcm[frame * 2]!;
    right[frame] = rendered.pcm[frame * 2 + 1]!;
  }
  const wav: Uint8Array = encodeWavPcm16(left, right, SAMPLE_RATE);
  return {
    wav,
    sha256: AutoMovieEnginePicture.digestAutoMovieBytes(wav),
    plan,
    analysis: rendered.analysis,
    loudness: rendered.loudness,
    lines,
  };
}
