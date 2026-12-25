import { AutoMovieIngestAudio } from "@automovie/exchange";
import { AutoMovieFilmSound } from "@automovie/film";
import type {
  IAutoMovieMixFilmSound,
  IAutoMovieProductionSoundPlan,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import { SAMPLE_RATE } from "./SAMPLE_RATE";
import { bindDialogueSpeakers } from "./bindDialogueSpeakers";
import { filmSoundFinding } from "./filmSoundFinding";
import { readFilmSoundAsset } from "./readFilmSoundAsset";
import { spokenLineSpan } from "./spokenLineSpan";

/**
 * Decode admitted dialogue at 48 kHz and place each line on the film clock.
 *
 * A line that repeats an id, lacks its files or has a recording that cannot be read
 * or holds no sample is left out, and speech past the final frame is cut there. Each is an error beside the
 * lines that sound. Warn of each line that names a speaker no actor is bound to
 * while it sounds; a line of an off-screen voice names none.
 */
export async function admitFilmDialogue(
  props: Pick<
    IAutoMovieMixFilmSound.IProps,
    "sound" | "frameRate" | "totalFrames" | "read"
  >,
): Promise<IAutoMovieResult<IAutoMovieMixFilmSound.ILine[], IAutoMovieVideoEncodingError, IAutoMovieMixFilmSound.ILine[]>> {

  const clock: Pick<
    IAutoMovieProductionSoundPlan,
    "fps" | "frameRate" | "sampleRate"
  > = {
    fps: props.frameRate.numerator / props.frameRate.denominator,
    frameRate: props.frameRate,
    sampleRate: SAMPLE_RATE,
  };
  const lines: IAutoMovieMixFilmSound.ILine[] = [];
  const warnings: IAutoMovieVideoEncodingError[] = [];
  const errors: IAutoMovieVideoEncodingError[] = [];
  const known: Set<string> = new Set();
  for (const [index, line] of props.sound.lines.entries()) {
    const path: string = `$input.sound.lines[${index}]`;
    if (known.has(line.id)) {
      errors.push(
        filmSoundFinding(
          `${path}.id`,
          line.id,
          "A unique film dialogue line ID.",
          `Film sound declares line id "${line.id}" more than once.`,
          "Assign a distinct line ID before rendering.",
        ),
      );
      continue;
    }
    known.add(line.id);
    const pcm: Awaited<ReturnType<typeof readFilmSoundAsset>> =
      await readFilmSoundAsset(props.read, line.pcm, `${path}.pcm`);
    if (!pcm.success) {
      errors.push(...pcm.errors);
      continue;
    }
    const receipt: Awaited<ReturnType<typeof readFilmSoundAsset>> =
      await readFilmSoundAsset(props.read, line.receipt, `${path}.receipt`);
    if (!receipt.success) {
      errors.push(...receipt.errors);
      continue;
    }
    let admitted: AutoMovieIngestAudio.IAdmission;
    try {
      admitted = AutoMovieIngestAudio.admitReceipt({
        line,
        pcmPath: line.pcm,
        pcm: pcm.value,
        receiptPath: line.receipt,
        receipt: receipt.value,
        sampleRate: SAMPLE_RATE,
      });
    } catch (cause: unknown) {
      errors.push(
        filmSoundFinding(
          path,
          cause,
          "A receipt and PCM recording matching the dialogue line.",
          cause instanceof Error ? cause.message : String(cause),
          "Restore the recorded PCM and its original receipt.",
          line.startFrame / clock.fps,
        ),
      );
      continue;
    }
    // The line is heard, and what its files state otherwise is told beside it.
    for (
      const [field, findings] of
      [["receipt", admitted.findings], ["pcm", admitted.audio.findings]] as const
    )
      for (const finding of findings ?? [])
        errors.push(filmSoundFinding(
          `${path}.${field}`,
          finding.path,
          "A receipt and a recording that agree with the dialogue line.",
          `Film sound line "${line.id}", ${finding.path}: ${finding.reason}`,
          "Restore the recorded PCM and its original receipt.",
          line.startFrame / clock.fps,
        ));
    let samples: Float32Array = admitted.audio.samples;
    // A recording without a sample is told above, and its line stays silent.
    if (samples.length === 0) continue;
    let endFrame: number = AutoMovieFilmSound.speechEndFrame(
      clock,
      line.startFrame,
      samples.length,
    );
    if (endFrame > props.totalFrames) {
      errors.push(
        filmSoundFinding(
          `${path}.startFrame`,
          {
            startFrame: line.startFrame,
            endFrame,
            totalFrames: props.totalFrames,
          },
          "The adopted speech span fits on the film clock.",
          `Film sound line "${line.id}" speaks until frame ${endFrame}, past the film's last frame ${props.totalFrames}.`,
          "Start the dialogue earlier or use a recording that fits the film.",
          line.startFrame / clock.fps,
        ),
      );
      if (line.startFrame >= props.totalFrames) continue;
      samples =
        samples.subarray(0, Math.floor((props.totalFrames - line.startFrame) / clock.fps * SAMPLE_RATE));
      endFrame = props.totalFrames;
    }
    const spoken: IAutoMovieMixFilmSound.ILine["line"] = spokenLineSpan(
      line,
      endFrame,
    );
    if (
      spoken.speaker !== undefined &&
      bindDialogueSpeakers(spoken, props.sound.speakers).length === 0
    )
      warnings.push({
        ...filmSoundFinding(
          `${path}.speaker`,
          spoken.speaker,
          "An actor bound to the line's speaker while the line sounds.",
          `Film sound line "${line.id}" is spoken by "${spoken.speaker}", whom no actor is bound to, so its lip-sync is not measured.`,
          "Bind the speaker to its actors in sound.speakers, or omit the speaker of an off-screen voice.",
          line.startFrame / clock.fps,
        ),
        severity: "warning",
      });
    lines.push({
      line: spoken,
      receipt: admitted.receipt,
      samples,
    });
  }
  return {
    ...(errors.length === 0 ? { success: true } : { success: false, errors }),
    value: lines,
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}
