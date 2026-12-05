import { AutoMovieEngineSound } from "@automovie/engine";
import type {
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieDialogueVisemeCompilation,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionPhonemeChunk,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

/**
 * Plan mouth motion for dialogue lines bound to one actor.
 *
 * Use one envelope jaw per speech frame. Split each phoneme chunk evenly
 * among its phonemes and place the corresponding visemes on the film clock.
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
      AutoMovieEngineSound.dialogueFrameLevels(
        clock,
        entry.line,
        entry.samples,
      ),
      AutoMovieEngineSound.dialogueEnvelopeJaw,
    );
    const chunks: readonly IAutoMovieProductionPhonemeChunk[] =
      entry.receipt.phonemeChunks ?? [];
    let ranges: IAutoMovieDialogueMouthTrack.ILine["ranges"] = null;
    if (chunks.length !== 0) {
      const joined: IAutoMovieDialogueVisemeCompilation =
        AutoMovieEngineSound.joinDialogueVisemes({
          line: entry.line,
          bindings: bound,
          visemes: AutoMovieEngineSound.phonemesToVisemes({ chunks }),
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
    });
  }
  return { fps, lines };
}

/**
 * The rate `admitFilmDialogue` decodes every line at.
 */
const SAMPLE_RATE: IAutoMovieProductionSoundPlan["sampleRate"] = 48_000;

interface IPlanDialogueMouthsProps {
  /**
   * The admitted lines, from `admitFilmDialogue`.
   */
  lines: readonly IAutoMovieMixFilmSound.ILine[];

  /**
   * The film's speaker-to-actor bindings.
   */
  speakers: readonly IAutoMovieDialogueSpeakerBinding[];

  /**
   * The film's exact frame rate the lines were admitted on.
   */
  frameRate: IAutoMovieProductionFrameRate;
}
