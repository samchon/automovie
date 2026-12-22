import type {
  IAutoMovieFilmSound,
  IAutoMovieMixFilmSound,
} from "@automovie/interface";

/**
 * The line as the sound plan places it, over its speech span.
 */
export function spokenLineSpan(
  line: IAutoMovieFilmSound.ILine,
  endFrame: number,
): IAutoMovieMixFilmSound.ILine["line"] {
  return {
    id: line.id,
    text: line.text,
    language: line.language,
    ...(line.speaker === undefined ? {} : { speaker: line.speaker }),
    ...(line.volume === undefined ? {} : { volume: line.volume }),
    startFrame: line.startFrame,
    endFrame,
  };
}
