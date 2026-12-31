import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerFilm } from "@automovie/interface";
import {
  AutoMovieRenderAudio,
  AutoMovieRenderVideo,
  type IAutoMovieRenderDrawScene,
} from "@automovie/render";

/**
 * Mix the soundtrack delivery would mix for a subject as direct interleaved
 * float32 PCM (skipping 16-bit WAVE encoding and SHA-256 hashing), with what
 * it had to leave out in words.
 *
 * @throws {Error} When nothing could be mixed, with every finding's reason.
 */
export async function mixInspectorSound(
  props: IMixInspectorSoundProps,
): Promise<IMixInspectorSoundResult> {
  const { instance }: IMixInspectorSoundProps = props;
  const rate: ReturnType<typeof AutoMovieRenderVideo.frameRate> =
    AutoMovieRenderVideo.frameRate(instance.fps);
  if (!rate.success) throw refusal(rate.errors);
  const count: ReturnType<IAutoMovieCompilerFilm["clock"]["frameCount"]> =
    AutoMovieCompiler.statelessFilm().clock.frameCount(
      instance.durationSeconds,
      rate.value,
    );
  if (!count.success)
    throw refusal([...(rate.warnings ?? []), ...count.errors]);
  const mixFilmPcm: typeof AutoMovieRenderAudio.mixFilmPcm =
    props.mix ?? AutoMovieRenderAudio.mixFilmPcm;
  const mixed: Awaited<ReturnType<typeof AutoMovieRenderAudio.mixFilmPcm>> =
    await mixFilmPcm({
      sound: instance.sound ?? { lines: [], cues: [], speakers: [] },
      frameRate: rate.value,
      totalFrames: count.value,
      read:
        props.read ??
        ((path: string): Promise<never> =>
          Promise.reject(
            new Error(
              `The page gives no reader for sound files, so "${path}" cannot be heard here.`,
            ),
          )),
      loudness: instance.delivery?.loudness,
      ...(instance.production === undefined
        ? {}
        : { production: instance.production }),
      ...(instance.prepareSoundEvents !== undefined
        ? { eventPreparation: instance.prepareSoundEvents() }
        : { events: instance.soundEvents?.() }),
    });
  const notices: string[] = [];
  const seenNotices: Set<string> = new Set();
  for (const finding of [
    ...(rate.warnings ?? []),
    ...(count.warnings ?? []),
    ...(mixed.success ? [] : mixed.errors),
    ...(mixed.warnings ?? []),
  ]) {
    const key: string = JSON.stringify([
      finding.severity,
      finding.path,
      finding.reason,
    ]);
    if (!seenNotices.has(key)) {
      seenNotices.add(key);
      notices.push(finding.reason);
    }
  }
  return {
    pcm: mixed.value.pcm,
    sampleRate: mixed.value.sampleRate,
    channels: mixed.value.channels,
    sha256: "pcm:soundtrack",
    notice: notices.length === 0 ? null : notices.join("\n"),
  };
}

/** Join the findings' reasons. */
function refusal(errors: readonly { readonly reason: string }[]): Error {
  return new Error(errors.map(({ reason }): string => reason).join("\n"), {
    cause: errors,
  });
}

interface IMixInspectorSoundProps {
  /** The mounted subject. */
  readonly instance: Pick<
    IAutoMovieRenderDrawScene,
    | "sound"
    | "soundEvents"
    | "prepareSoundEvents"
    | "delivery"
    | "production"
    | "fps"
    | "durationSeconds"
  >;

  /** Reads one file the sound list names. */
  readonly read?: ((path: string) => Promise<Uint8Array>) | undefined;

  /** Optional mixer seam for testing warning and error notice propagation. */
  readonly mix?: typeof AutoMovieRenderAudio.mixFilmPcm | undefined;
}

interface IMixInspectorSoundResult {
  /** Interleaved float32 PCM mix for direct Web Audio playback. */
  readonly pcm: Float32Array;
  /** Samples per second. */
  readonly sampleRate: number;
  /** Interleaved channel count. */
  readonly channels: number;
  /** Cue identity tag shared between decoded table and playback cue. */
  readonly sha256: string;
  /** Why part of the sound is missing, or null. */
  readonly notice: string | null;
}
