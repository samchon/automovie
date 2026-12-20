import { AutoMovieCompiler, type IAutoMovieCompilerFilm } from "@automovie/compiler";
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
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    return {
      index,
      seconds,
      guide: source(cameras.shown),
      film: cameras.layers.map(
        (layer: IAutoMovieDrawnFilmCameras.ILayer): IAutoMovieControlRecordCamera.ILayer => ({
          ...source(layer),
          weight: layer.weight,
        }),
      ),
    };
  } finally {
    compiler.close();
  }

  function source(drawn: IAutoMovieDrawnFilmCameras.ISource): IAutoMovieControlRecordCamera.ISource {
    const result: ReturnType<IAutoMovieCompilerFilm["pinhole"]> =
      compiler.film.pinhole(drawn.projection);
    if (!result.success)
      throw new Error(result.errors.map((finding) => finding.reason).join(" "), {
        cause: result.errors,
      });
    return { entry: drawn.entry, shot: drawn.shot, time: drawn.time, camera: result.value };
  }
}
