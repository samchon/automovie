import type { IAutoMovieSequenceDisplay } from "@automovie/interface";

import type { IAutoMovieRenderDrawnSource } from "../../film/IAutoMovieRenderDrawnSource";
import { preparePlacedPlay } from "../draw-session/preparePlacedPlay";
import type { IShotEffectPlacement } from "../shot-effects/IShotEffectPlacement";
import type { IFilmSurfacesProps } from "./IFilmSurfacesProps";
import type { ISurfaceFrames } from "./ISurfaceFrames";
import { preparePlaySurfaces } from "./preparePlaySurfaces";

/**
 * Read a film's surfaces right after a placement.
 *
 * A gap has none. Each play prepares its surfaces when it is first shown.
 */
export function prepareFilmSurfaces(
  props: IFilmSurfacesProps,
  playAt: NonNullable<IAutoMovieRenderDrawnSource.IStage["playAt"]> = preparePlacedPlay(
    props.production,
  ),
): (seconds: number, placed?: IShotEffectPlacement) => ISurfaceFrames {
  const plays: Map<string, ReturnType<typeof preparePlaySurfaces>> = new Map();
  return (seconds, placed) => {
    const entry: IAutoMovieSequenceDisplay.ISpan | null = playAt(
      seconds,
      placed,
    );
    if (entry === null) return { frames: [], faults: [] };
    let read: ReturnType<typeof preparePlaySurfaces> | undefined = plays.get(
      entry.entryId,
    );
    if (read === undefined) {
      read = preparePlaySurfaces(props, entry);
      plays.set(entry.entryId, read);
    }
    return read(seconds);
  };
}
