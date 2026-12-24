import type { IAutoMovieRenderSoftPropFrame, IAutoMovieSequenceDisplay } from "@automovie/interface";

import type { IShotEffectPlacement } from "../shot-effects/IShotEffectPlacement";
import type { IFilmClothProps } from "./IFilmClothProps";
import { preparePlayCloth } from "./preparePlayCloth";

/**
 * Read a film's garments right after a placement.
 *
 * An output second shows the play whose central span holds it. A placed shot
 * names its own play by the shot and its second, as a transition's outgoing shot
 * does. A gap has no garments. Each play prepares its garments when it is first
 * shown.
 */
export function prepareFilmCloth(
  props: IFilmClothProps,
): (seconds: number, placed?: IShotEffectPlacement) => readonly IAutoMovieRenderSoftPropFrame[] {
  const { production } = props;
  const { entries, layers = [] }: IAutoMovieSequenceDisplay = production.layout;
  const all: IAutoMovieSequenceDisplay["entries"] = [...entries, ...layers.flatMap(({ clips }) => clips)];
  const plays: Map<string, ReturnType<typeof preparePlayCloth>> = new Map();

  function playOf(seconds: number, placed: IShotEffectPlacement | undefined): IAutoMovieSequenceDisplay.IEntry | null {
    if (placed === undefined) {
      const live: IAutoMovieSequenceDisplay.IEntry | undefined =
        entries.find(({ end }) => seconds < end) ?? entries.at(-1);
      return live?.type === "play" ? live : null;
    }
    const { shot, time } = placed;
    const entry: IAutoMovieSequenceDisplay.IEntry | undefined = all.find((one) =>
      one.type === "play" && one.play.shotId === shot &&
      production.layerClock(one.entryId, seconds).value?.shotSecond === time);
    if (entry === undefined)
      throw new Error(`No play of shot "${shot}" stands at its second ${time} at ${seconds} s of the film`);
    return entry;
  }

  return (seconds, placed) => {
    const entry: IAutoMovieSequenceDisplay.IEntry | null = playOf(seconds, placed);
    if (entry === null) return [];
    let read: ReturnType<typeof preparePlayCloth> | undefined = plays.get(entry.entryId);
    if (read === undefined) {
      read = preparePlayCloth(props, entry);
      plays.set(entry.entryId, read);
    }
    return read(seconds);
  };
}
