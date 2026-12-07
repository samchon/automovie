import type {
  IAutoMovieDialogueLipSync,
  IAutoMovieDialogueMouthTrack,
  IAutoMovieMixFilmSound,
} from "@automovie/interface";

/**
 * The entry of a line bound to an actor but not measured.
 */
export function unmeasured(
  entry: IAutoMovieMixFilmSound.ILine,
  planned: IAutoMovieDialogueMouthTrack.ILine,
  reason: "envelope-jaw" | "mouth-not-drawn",
): IAutoMovieDialogueLipSync {
  return {
    line: entry.line.id,
    actor: planned.actor,
    status: "unmeasured",
    reason,
  };
}
