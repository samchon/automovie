import type {
  IAutoMovieCompilerFilm,
  IAutoMovieProductionReader,
} from "@automovie/interface";

/**
 * A small delivered edit for consumers of the film service. The case gives the
 * central frame counts, exact openings and any dissolved spans. No rounding,
 * staging, shot preparation or boundary query decides those inputs.
 */
export function createTestSchedule(
  production: IAutoMovieProductionReader,
  counts: readonly number[],
  transitionSpans: IAutoMovieCompilerFilm.ISchedule["transitionSpans"] = [],
  openings: ReadonlyMap<number, number> = new Map(),
): IAutoMovieCompilerFilm.ISchedule {
  const { rate, duration, entries } = production.layout;
  const frames: IAutoMovieCompilerFilm.IFrame[] = [];
  const deliveredCut: IAutoMovieCompilerFilm.ICutEntry[] = [];
  for (const [place, entry] of entries.entries()) {
    const first = frames.length;
    const end = first + counts[place]!;
    deliveredCut.push({ ...entry, liveFrames: [first, end] });
    for (let index = first; index < end; ++index) {
      const productionSecond = openings.get(index) ?? index * rate.denominator / rate.numerator;
      const span = transitionSpans.find((item) =>
        item.entry === place && item.start <= productionSecond && productionSecond < item.end);
      const active = span ? [entries[place - 1]!, entry] : [entry];
      const sources = active.map((one): IAutoMovieCompilerFilm.ISource => {
        if (!one.play) throw new Error("Expected a pictured play.");
        const shotSecond = one.play.central.start + (productionSecond - one.start) * one.play.playbackRate;
        return { entryId: one.entryId, shotId: one.play.shotId, shotSecond, filmSecond: shotSecond };
      });
      const transition = span ? {
        kind: span.kind,
        progress: (productionSecond - span.start) / span.duration,
      } : null;
      frames.push({
        index, productionSecond, live: entry.entryId, transition, sources,
        shown: transition && transition.progress < 0.5 ? active[0]!.entryId : entry.entryId,
        entries: span ? [active[0]!.entryId, entry.entryId] : [entry.entryId],
      });
    }
  }
  return { rate, frames, terminal: duration, deliveredCut, transitionSpans, editorialMarkers: [] };
}
