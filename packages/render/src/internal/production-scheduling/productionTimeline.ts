import type {
  IAutoMoviePlaybackEntry,
  IAutoMoviePlaybackTimeline,
  IAutoMovieSequenceDisplay,
} from "@automovie/interface";

/** Detach play metadata for capture reports. Gaps keep their layout indices. */
export function productionTimeline(
  production: IAutoMovieSequenceDisplay,
): IAutoMoviePlaybackTimeline {
  const entries: IAutoMoviePlaybackEntry[] = [];
  for (const [index, entry] of production.entries.entries()) {
    if (entry.type !== "play") continue;
    entries.push({
      entry: index,
      shot: entry.play.shotId,
      start: entry.activeStart,
      played: entry.play.played,
      offset: entry.play.trim.start,
      playbackRate: entry.play.playbackRate,
    });
  }
  return { runtime: production.duration, entries };
}
