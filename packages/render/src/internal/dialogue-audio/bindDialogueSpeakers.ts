import type {
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieMixFilmSound,
} from "@automovie/interface";

import type { IBoundSpeaker } from "./IBoundSpeaker";

/**
 * Every actor bound to a line's speaker while the line sounds.
 *
 * Several actors may share a speaker, as a choir or a shouting crowd does. A
 * binding over a span of the film gives its actor the frames that the span and
 * the line have in common.
 */
export function bindDialogueSpeakers(
  line: Pick<
    IAutoMovieMixFilmSound.ILine["line"],
    "speaker" | "startFrame" | "endFrame"
  >,
  speakers: readonly IAutoMovieDialogueSpeakerBinding[],
): IBoundSpeaker[] {
  return speakers
    .filter(
      (binding: IAutoMovieDialogueSpeakerBinding): boolean =>
        binding.speaker === line.speaker,
    )
    .map(
      (binding: IAutoMovieDialogueSpeakerBinding): IBoundSpeaker => ({
        binding,
        startFrame: Math.max(line.startFrame, binding.startFrame ?? 0),
        endFrame: Math.min(line.endFrame, binding.endFrame ?? line.endFrame),
      }),
    )
    .filter(
      ({ startFrame, endFrame }: IBoundSpeaker): boolean =>
        startFrame < endFrame,
    );
}
