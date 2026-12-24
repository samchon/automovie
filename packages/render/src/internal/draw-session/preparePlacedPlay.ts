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
): (
  seconds: number,
  placed?: IShotEffectPlacement,
) => IAutoMovieSequenceDisplay.IEntry | null {
  const { entries, layers = [] }: IAutoMovieSequenceDisplay = production.layout;
  const all: IAutoMovieSequenceDisplay["entries"] = [
    ...entries,
    ...layers.flatMap(({ clips }) => clips),
  ];
  return (seconds, placed) => {
    if (placed === undefined) {
      const live: IAutoMovieSequenceDisplay.IEntry | undefined =
        entries.find(({ end }) => seconds < end) ?? entries.at(-1);
      return live?.type === "play" ? live : null;
    }
    const { shot, time } = placed;
    const entry: IAutoMovieSequenceDisplay.IEntry | undefined = all.find((
      one,
    ) =>
      one.type === "play" && one.play.shotId === shot &&
      production.layerClock(one.entryId, seconds).value?.shotSecond === time);
    if (entry === undefined)
      throw new Error(`No play of shot "${shot}" stands at its second ${time} at ${seconds} s of the film`);
    return entry;
  };
}
