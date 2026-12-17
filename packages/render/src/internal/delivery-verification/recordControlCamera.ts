import { AutoMovieCoreProjection } from "@automovie/core";
import type {
  IAutoMovieControlRecordCamera,
  IAutoMovieDrawnFilmCameras,
} from "@automovie/interface";

/**
 * State one output frame's cameras for the control record.
 *
 * Throw when the frame's beauty picture reports no cameras, or when one of them
 * is no pinhole camera, because the record would place its channels nowhere.
 */
export function recordControlCamera(
  index: number,
  seconds: number,
  cameras: IAutoMovieDrawnFilmCameras | undefined,
): IAutoMovieControlRecordCamera {
  if (cameras === undefined)
    throw new Error(`Control frame ${index} reports no film camera`);
  return {
    index,
    seconds,
    guide: source(cameras.shown),
    film: cameras.layers.map(
      (
        layer: IAutoMovieDrawnFilmCameras.ILayer,
      ): IAutoMovieControlRecordCamera.ILayer => ({
        ...source(layer),
        weight: layer.weight,
      }),
    ),
  };
}

function source(
  drawn: IAutoMovieDrawnFilmCameras.ISource,
): IAutoMovieControlRecordCamera.ISource {
  return {
    entry: drawn.entry,
    shot: drawn.shot,
    time: drawn.time,
    camera: AutoMovieCoreProjection.readPinholeCamera(drawn.projection),
  };
}
