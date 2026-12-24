import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieMixFilmSound } from "@automovie/interface";
import {
  AutoMovieRenderAudio,
  AutoMovieRenderVideo,
  type IAutoMovieRenderDrawScene,
} from "@automovie/render";

/**
 * Mix the soundtrack delivery would mix for a subject, with what it had to
 * leave out in words.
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
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  let totalFrames: number;
  try {
    const count: ReturnType<typeof compiler.film.clock.frameCount> =
      compiler.film.clock.frameCount(instance.durationSeconds, rate.value);
    if (!count.success) throw refusal(count.errors);
    totalFrames = count.value;
  } finally {
    compiler.close();
  }
  const mixed: Awaited<ReturnType<typeof AutoMovieRenderAudio.mixFilmSound>> =
    await AutoMovieRenderAudio.mixFilmSound({
      sound: instance.sound ?? { lines: [], cues: [], speakers: [] },
      frameRate: rate.value,
      totalFrames,
      read:
        props.read ??
        ((path: string): Promise<never> =>
          Promise.reject(
            new Error(
              `The page gives no reader for sound files, so "${path}" cannot be heard here.`,
            ),
          )),
      loudness: instance.delivery?.loudness,
      ...(instance.prepareSoundEvents !== undefined
        ? { eventPreparation: instance.prepareSoundEvents() }
        : { events: instance.soundEvents?.() }),
    });
  if (mixed.success)
    return { wav: mixed.value.wav, sha256: mixed.value.sha256, notice: null };
  if (mixed.value === null || !("wav" in mixed.value))
    throw refusal(mixed.errors);
  return {
    wav: mixed.value.wav,
    sha256: mixed.value.sha256,
    notice: refusal(mixed.errors).message,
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
    | "fps"
    | "durationSeconds"
  >;

  /** Reads one file the sound list names. */
  readonly read?: ((path: string) => Promise<Uint8Array>) | undefined;
}

interface IMixInspectorSoundResult extends Pick<
  IAutoMovieMixFilmSound.IResult,
  "wav" | "sha256"
> {
  /** Why part of the sound is missing, or null. */
  readonly notice: string | null;
}
