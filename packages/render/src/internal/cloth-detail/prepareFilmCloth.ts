import type { IAutoMovieSequenceDisplay } from "@automovie/interface";

import { preparePlacedPlay } from "../draw-session/preparePlacedPlay";
import type { IShotEffectPlacement } from "../shot-effects/IShotEffectPlacement";
import type { IClothFrames } from "../soft-surface/IClothFrames";
import type { IFilmClothProps } from "./IFilmClothProps";
import { preparePlayCloth } from "./preparePlayCloth";

/**
 * Read a film's garments right after a placement.
 *
 * A gap has no garments. Each play prepares its garments when it is first shown.
 */
export function prepareFilmCloth(
  props: IFilmClothProps,
): (seconds: number, placed?: IShotEffectPlacement) => IClothFrames {
  const playAt: ReturnType<typeof preparePlacedPlay> = preparePlacedPlay(
    props.production,
  );
  const plays: Map<string, ReturnType<typeof preparePlayCloth>> = new Map();
  return (seconds, placed) => {
    const entry: IAutoMovieSequenceDisplay.IEntry | null = playAt(
      seconds,
      placed,
    );
    if (entry === null) return { frames: [], faults: [] };
    let read: ReturnType<typeof preparePlayCloth> | undefined = plays.get(
      entry.entryId,
    );
    if (read === undefined) {
      read = preparePlayCloth(props, entry);
      plays.set(entry.entryId, read);
    }
    return read(seconds);
  };
}
