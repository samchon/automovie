import type {
  IAutoMovieProductionReader,
  IAutoMovieSequenceDisplay,
} from "@automovie/interface";

import { statelessFilm } from "../compiler-services/statelessFilm";

/** Resolve a practical screen's shot-local second in the mounted edit. */
export function prepareNestedPlay(
  reader: Pick<IAutoMovieProductionReader, "layerClock">,
  first: (shot: string) => IAutoMovieSequenceDisplay.IEntry | undefined,
): (shot: string, sourceSecond: number) => {
  readonly entryId: string;
  readonly filmSeconds: number;
  readonly exactClock: boolean;
} | null {
  interface IClock {
    readonly offset: number;
    readonly rate: number;
  }
  const clocks = new Map<string, IClock>();
  return (shot, sourceSecond) => {
    const entry = first(shot);
    if (!entry) return null;
    const { entryId, activeStart: start, activeEnd: end } = entry;
    const projected = statelessFilm().screenClock(reader, entryId, sourceSecond);
    if (projected !== undefined && projected !== null)
      return { entryId, filmSeconds: projected, exactClock: true };
    // Keep the existing fallback placement for an unavailable occurrence.
    // A clamped read cannot certify an inverse rejected by the edit clock.
    let clock = clocks.get(entryId);
    if (!clock) {
      const opening = reader.layerClock(entryId, start);
      const offset = opening.value?.shotSecond;
      if (offset !== undefined) {
        const probe = start + (end > start ? Math.min(0.5, (end - start) * 0.5) : 0.5);
        const sample = reader.layerClock(entryId, probe);
        const next = sample.value?.shotSecond;
        const rate = next !== undefined && probe > start && next !== offset
          ? (next - offset) / (probe - start)
          : entry.play?.playbackRate ?? 1;
        clock = { offset, rate };
        // Failed reads may recover. Never retain their partial values.
        if (opening.success && sample.success) clocks.set(entryId, clock);
      }
    }
    const filmSeconds = clock && clock.rate > 0
      ? start + (sourceSecond - clock.offset) / clock.rate
      : start + sourceSecond;
    const verified = reader.layerClock(entryId, filmSeconds);
    const exactClock = projected === undefined && start <= filmSeconds && filmSeconds <= end &&
      verified.success && verified.value.shotSecond === sourceSecond;
    return { entryId, filmSeconds, exactClock };
  };
}
