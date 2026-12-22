import { AutoMovieFilmSound } from "@automovie/film";
import { AutoMovieGeometrySpeechOperations } from "@automovie/geometry";
import type {
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieDialogueVisemeCompilation,
  IAutoMovieProductionPhonemeChunk,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

import type { IPlanDialogueMouthsProps } from "./IPlanDialogueMouthsProps";
import { SAMPLE_RATE } from "./SAMPLE_RATE";

/**
 * Plan mouth motion for dialogue lines bound to one actor.
 *
 * Use one envelope jaw per speech frame. Split each phoneme chunk evenly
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
    const bound: IAutoMovieDialogueSpeakerBinding[] = props.speakers.filter(
      (binding: IAutoMovieDialogueSpeakerBinding): boolean =>
        entry.line.speaker !== undefined &&
        binding.speaker === entry.line.speaker,
    );
    if (bound.length !== 1) continue;

    const jaw: number[] = Array.from(
      AutoMovieFilmSound.dialogueFrameLevels(clock, entry.line, entry.samples),
      AutoMovieFilmSound.dialogueEnvelopeJaw,
    );
    const chunks: readonly IAutoMovieProductionPhonemeChunk[] =
      entry.receipt.phonemeChunks ?? [];
    let ranges: IAutoMovieDialogueMouthTrack.ILine["ranges"] = null;
    if (chunks.length !== 0) {
      const joined: IAutoMovieDialogueVisemeCompilation =
        AutoMovieFilmSound.joinDialogueVisemes({
          line: entry.line,
          bindings: bound,
          visemes: AutoMovieFilmSound.phonemesToVisemes({ chunks }),
          sourceSampleRate: entry.receipt.sourceSampleRate,
          fps,
        });
      if (joined.timeline === null)
        throw new Error(
          `Dialogue line "${entry.line.id}" bound to one actor did not join its visemes.`,
        );
      ranges = joined.timeline.ranges;
    }
    lines.push({
      line: entry.line.id,
      actor: bound[0]!.actor,
      startFrame: entry.line.startFrame,
      endFrame: entry.line.endFrame,
      jaw,
      ranges,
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
