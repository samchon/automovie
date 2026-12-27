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
): (
  seconds: number,
  placed?: IShotEffectPlacement,
) => IAutoMovieSequenceDisplay.IEntry | null {
  const { entries, layers = [] }: IAutoMovieSequenceDisplay = layout;
  const byShot: Map<string, IAutoMovieSequenceDisplay.IEntry[]> = new Map();
  const byId: Map<string, IAutoMovieSequenceDisplay.IEntry> = new Map();
  for (const entry of [...entries, ...layers.flatMap(({ clips }) => clips)]) {
    if (entry.type !== "play") continue;
    const group: IAutoMovieSequenceDisplay.IEntry[] = byShot.get(entry.play.shotId) ??
      [];
    group.push(entry);
    byShot.set(entry.play.shotId, group);
    byId.set(entry.entryId, entry);
  }
  return (seconds, placed) => {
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
    const named = entryId === undefined ? undefined : byId.get(entryId);
    const entry = entryId === undefined
      ? byShot.get(shot)?.find(matches)
      : named && matches(named)
        ? named
        : undefined;
    if (entry === undefined)
      throw new Error(`No play of shot "${shot}" stands at its second ${time} at ${seconds} s of the film`);
    return entry;
  };
}
