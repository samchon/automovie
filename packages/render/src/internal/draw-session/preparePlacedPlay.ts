import type {
  IAutoMovieProductionReader,
  IAutoMovieSequenceDisplay,
} from "@automovie/interface";

import type { IShotEffectPlacement } from "../shot-effects/IShotEffectPlacement";

/**
 * Find the play that a placement shows.
 *
 * An output second shows the play whose central span holds it. A placed shot
 * names its own play by the shot and its second, as a transition's outgoing shot
 * does. A gap has none.
 */
export function preparePlacedPlay(
  production: Pick<IAutoMovieProductionReader, "layout" | "layerClock">,
  layout: IAutoMovieSequenceDisplay = production.layout,
): IPlacement {
  const { entries, layers = [] }: IAutoMovieSequenceDisplay = layout;
  let index: IIndex | undefined;
  function occurrences(): IIndex {
    if (index) return index;
    const byShot = new Map<string, IAutoMovieSequenceDisplay.IEntry[]>();
    const byId = new Map<string, IAutoMovieSequenceDisplay.IEntry>();
    function include(entry: IAutoMovieSequenceDisplay.IEntry): void {
      if (entry.type !== "play") return;
      const { shotId } = entry.play;
      const group = byShot.get(shotId);
      if (group) group.push(entry);
      else byShot.set(shotId, [entry]);
      byId.set(entry.entryId, entry);
    }
    for (const entry of entries) include(entry);
    for (const layer of layers)
      for (const clip of layer.clips) include(clip);
    index = { byShot, byId };
    return index;
  }
  function playAt(seconds: number, placed?: IShotEffectPlacement): IAutoMovieSequenceDisplay.IEntry | null {
    if (placed === undefined) {
      let low: number = 0;
      let high: number = entries.length;
      while (low < high) {
        const mid: number = (low + high) >>> 1;
        if (seconds < entries[mid]!.end) high = mid;
        else low = mid + 1;
      }
      const live: IAutoMovieSequenceDisplay.IEntry | undefined =
        entries[low] ?? entries.at(-1);
      return live?.type === "play" ? live : null;
    }
    const { shot, time, entryId } = placed;
    const matches = (one: IAutoMovieSequenceDisplay.IEntry): boolean =>
      one.play?.shotId === shot &&
      production.layerClock(one.entryId, seconds).value?.shotSecond === time;
    const { byId, byShot } = occurrences();
    const named = entryId === undefined ? undefined : byId.get(entryId);
    const entry = entryId === undefined
      ? byShot.get(shot)?.find(matches)
      : named && matches(named)
        ? named
        : undefined;
    if (entry === undefined)
      throw new Error(`No play of shot "${shot}" stands at its second ${time} at ${seconds} s of the film`);
    return entry;
  }
  return Object.assign(playAt, {
    first: (shot: string) => occurrences().byShot.get(shot)?.[0],
    named: (id: string) => occurrences().byId.get(id),
  });
}

interface IPlacement {
  (seconds: number, placed?: IShotEffectPlacement): IAutoMovieSequenceDisplay.IEntry | null;
  first(shot: string): IAutoMovieSequenceDisplay.IEntry | undefined;
  named(id: string): IAutoMovieSequenceDisplay.IEntry | undefined;
}

interface IIndex {
  readonly byShot: ReadonlyMap<string, readonly IAutoMovieSequenceDisplay.IEntry[]>;
  readonly byId: ReadonlyMap<string, IAutoMovieSequenceDisplay.IEntry>;
}
