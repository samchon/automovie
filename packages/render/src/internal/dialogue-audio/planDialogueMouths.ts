import { AutoMovieFilmSound } from "@automovie/film";
import { AutoMovieGeometrySpeechOperations } from "@automovie/geometry";
import type {
  IAutoMovieDialogueActivityRange,
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDialogueVisemeCompilation,
  IAutoMovieProductionPhonemeChunk,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

import type { IBoundSpeaker } from "./IBoundSpeaker";
import type { IPlanDialogueMouthsProps } from "./IPlanDialogueMouthsProps";
import { SAMPLE_RATE } from "./SAMPLE_RATE";
import { bindDialogueSpeakers } from "./bindDialogueSpeakers";

/**
 * Plan mouth motion for every actor that speaks a dialogue line.
 *
 * A line's mouth is computed once, and each actor bound to its speaker gets it
 * over the frames that actor speaks.
 *
 * Use one envelope jaw per speech frame, by the range of levels of each binding. Split each phoneme chunk evenly
 * among its phonemes and place the corresponding visemes on the film clock. A
 * declared volume sets how far the jaw opens in them.
 *
 * @param props The admitted lines, speaker bindings and admission frame rate.
 * @returns The film's dialogue mouth track.
 */
export function planDialogueMouths(
  props: IPlanDialogueMouthsProps,
): IAutoMovieDialogueMouthTrack {
  const fps: number = props.frameRate.numerator / props.frameRate.denominator;
  const clock: Pick<
    IAutoMovieProductionSoundPlan,
    "fps" | "frameRate" | "sampleRate"
  > = { fps, frameRate: props.frameRate, sampleRate: SAMPLE_RATE };
  const lines: IAutoMovieDialogueMouthTrack.ILine[] = [];
  for (const entry of props.lines) {
    const bound: IBoundSpeaker[] = bindDialogueSpeakers(
      entry.line,
      props.speakers,
    );
    if (bound.length === 0) continue;

    const levels: Float64Array = AutoMovieFilmSound.dialogueFrameLevels(
      clock,
      entry.line,
      entry.samples,
    );
    // A crowd that shares the usual range shares one envelope.
    const jaws: Map<IAutoMovieDialogueActivityRange | undefined, number[]> = new Map();
    function jawOf(
      range: IAutoMovieDialogueActivityRange | undefined,
    ): number[] {
      const jaw: number[] = jaws.get(range) ??
        AutoMovieFilmSound.dialogueEnvelopeJaws(levels, range);
      jaws.set(range, jaw);
      return jaw;
    }
    const chunks: readonly IAutoMovieProductionPhonemeChunk[] =
      entry.receipt.phonemeChunks ?? [];
    let ranges: IAutoMovieDialogueMouthTrack.ILine["ranges"] = null;
    if (chunks.length !== 0) {
      const joined: IAutoMovieDialogueVisemeCompilation =
        AutoMovieFilmSound.joinDialogueVisemes({
          line: entry.line,
          bindings: [bound[0]!.binding],
          visemes: AutoMovieFilmSound.phonemesToVisemes({ chunks }),
          sourceSampleRate: entry.receipt.sourceSampleRate,
          fps,
        });
      if (joined.timeline === null)
        throw new Error(
          `Dialogue line "${entry.line.id}" did not join its visemes.`,
        );
      ranges = joined.timeline.ranges;
    }
    for (const { binding, startFrame, endFrame } of bound)
      lines.push({
        line: entry.line.id,
        actor: binding.actor,
        startFrame,
        endFrame,
        jaw: jawOf(binding.activity).slice(
          startFrame - entry.line.startFrame,
          endFrame - entry.line.startFrame,
        ),
        ranges,
        ...(binding.channels && { channels: binding.channels }),
        ...(entry.line.volume === undefined
          ? {}
          : {
              voiceEffort: AutoMovieGeometrySpeechOperations.voiceEffort(
                entry.line.volume,
              ),
            }),
      });
  }
  return { fps, lines };
}
