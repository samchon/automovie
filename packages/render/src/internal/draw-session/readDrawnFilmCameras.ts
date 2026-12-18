import { AutoMovieCorePlayback } from "@automovie/core";
import type {
  IAutoMovieDrawnFilmCameras,
  IAutoMovieInspectionCamera,
  IAutoMoviePlaybackLayer,
  IAutoMoviePlaybackTimeline,
} from "@automovie/interface";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import type { IDrawFilm } from "./IDrawFilm";

/**
 * Attribute a film picture's applied projections to its shots: `shown` drew the
 * shown layer and `held` the layers placed before it, in composition order.
 *
 * Return undefined when a projection is unknown, because its matrix was
 * singular.
 */
export function readDrawnFilmCameras(
  film: Pick<IDrawFilm, "layers" | "composition" | "placed">,
  cut: IAutoMoviePlaybackTimeline | undefined,
  seconds: number,
  shown: IProjection | undefined,
  held: readonly (IProjection | undefined)[],
): IAutoMovieDrawnFilmCameras | undefined {
  if (shown === undefined || held.includes(undefined)) return undefined;
  const { placed } = film;
  const source: IAutoMovieDrawnFilmCameras.ISource =
    placed === null
      ? { entry: null, shot: null, time: seconds, projection: shown }
      : {
          entry: placed.entry,
          shot: placed.shot,
          time:
            film.layers?.find(
              (layer: IAutoMoviePlaybackLayer): boolean =>
                layer.entry === placed.entry,
            )?.time ??
            AutoMovieCorePlayback.playbackEntryTime(
              cut!.entries[placed.entry]!,
              seconds,
            ),
          projection: shown,
        };
  return {
    shown: source,
    layers:
      film.composition === null
        ? [{ ...source, weight: 1 }]
        : film.composition.layers.map(
            (
              drawing: AutoMovieRenderDraw.ICompositeLayer,
            ): IAutoMovieDrawnFilmCameras.ILayer => ({
              entry: drawing.layer.entry,
              shot: drawing.layer.shot,
              time: drawing.layer.time,
              projection:
                drawing === film.composition!.shown
                  ? shown
                  : held[film.composition!.beforeShown.indexOf(drawing)]!,
              weight: drawing.weight,
            }),
          ),
  };
}

type IProjection = IAutoMovieInspectionCamera.IProjectionIdentity;
