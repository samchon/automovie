import { AutoMovieEngineSound } from "@automovie/engine";
import { AutoMovieIngestAudio } from "@automovie/ingest";
import type {
  IAutoMovieAdmitProductionTtsReceipt,
  IAutoMovieFilmSound,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

/**
 * Decode admitted dialogue at 48 kHz and place each line on the film clock.
 *
 * Reject duplicate ids before calling the host reader. Refuse missing assets,
 * invalid receipts and speech beyond the final frame.
 */
export async function admitFilmDialogue(
  props: Pick<
    IAutoMovieMixFilmSound.IProps,
    "sound" | "frameRate" | "totalFrames" | "read"
  >,
): Promise<IAutoMovieMixFilmSound.ILine[]> {
  const seen: Set<string> = new Set();
  for (const line of props.sound.lines) {
    if (seen.has(line.id))
      throw new Error(
        `Film sound declares line id "${line.id}" more than once.`,
      );
    seen.add(line.id);
  }
  async function read(path: string): Promise<Uint8Array> {
    try {
      return await props.read(path);
    } catch (cause) {
      throw new Error(`Film sound cannot read "${path}".`, { cause });
    }
  }

  const clock: Pick<
    IAutoMovieProductionSoundPlan,
    "fps" | "frameRate" | "sampleRate"
  > = {
    fps: props.frameRate.numerator / props.frameRate.denominator,
    frameRate: props.frameRate,
    sampleRate: SAMPLE_RATE,
  };
  const lines: IAutoMovieMixFilmSound.ILine[] = [];
  for (const line of props.sound.lines) {
    const admitted: IAutoMovieAdmitProductionTtsReceipt.IResult =
      AutoMovieIngestAudio.admitReceipt({
        line,
        pcmPath: line.pcm,
        pcm: await read(line.pcm),
        receiptPath: line.receipt,
        receipt: await read(line.receipt),
        sampleRate: SAMPLE_RATE,
      });
    const endFrame: number = AutoMovieEngineSound.speechEndFrame(
      clock,
      line.startFrame,
      admitted.audio.samples.length,
    );
    if (endFrame > props.totalFrames)
      throw new Error(
        `Film sound line "${line.id}" speaks until frame ${endFrame}, past the film's last frame ${props.totalFrames}.`,
      );
    lines.push({
      line: span(line, endFrame),
      receipt: admitted.receipt,
      samples: admitted.audio.samples,
    });
  }
  return lines;
}

/**
 * The mixer's fixed rate; every adopted line is decoded to it.
 */
const SAMPLE_RATE: IAutoMovieProductionSoundPlan["sampleRate"] = 48_000;

/**
 * The line as the sound plan places it, over its speech span.
 */
function span(
  line: IAutoMovieFilmSound.ILine,
  endFrame: number,
): IAutoMovieMixFilmSound.ILine["line"] {
  return {
    id: line.id,
    text: line.text,
    language: line.language,
    ...(line.speaker === undefined ? {} : { speaker: line.speaker }),
    startFrame: line.startFrame,
    endFrame,
  };
}
