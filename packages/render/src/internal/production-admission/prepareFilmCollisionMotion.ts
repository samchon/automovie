import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { statelessFilm } from "../compiler-services/statelessFilm";
import { withFrameGrid } from "../encoded-timing/withFrameGrid";
import type { IInspectFilmProductionProps } from "./IInspectFilmProductionProps";
import { SETTLED_MOTION_LIMITS } from "./SETTLED_MOTION_LIMITS";

/**
 * Prepares collision observation between consecutive output instants.
 *
 * Cuts and declared breaks end continuity. The subject must place synchronously.
 */
export function prepareFilmCollisionMotion(
  props: Pick<IInspectFilmProductionProps, "geometry" | "fps" | "straying"> & {
    readonly production: Pick<
      IInspectFilmProductionProps["production"],
      "playback"
    >;
    readonly sample: Pick<
      IInspectFilmProductionProps["sample"],
      "time" | "place"
    >;
  },
  layersAt: (
    seconds: number,
  ) => AutoMovieRenderInspection.IPlacedSceneCollisionProps["layers"],
): AutoMovieRenderInspection.IPlacedSceneCollisionMotionProps | undefined {
  const { production, geometry, sample, fps } = props;
  if (sample.place === undefined || fps === undefined || fps <= 0)
    return undefined;
  const seconds: number = sample.time.filmTime;
  const playback: IAutoMovieRenderFilmProduction["playback"] = production.playback;
  const { from, continuous } = withFrameGrid(playback?.production.rate ?? fps, (
    grid,
  ) => {
    let index: number;
    if (sample.time.outputFrame !== undefined) index = sample.time.outputFrame;
    else {
      const floor: number = grid.frame(seconds, "floor");
      index = seconds - grid.seconds(floor) <= 4 * Number.EPSILON * Math.max(1, seconds)
        ? floor
        : grid.frame(seconds, "ceiling");
    }
    const from: number = index === 0 ? -1 : grid.seconds(index - 1);
    if (playback === undefined || from < 0) return { from, continuous: true };
    const classified = statelessFilm().boundary({
      production: playback.production,
      before: from,
      after: seconds,
      ...(playback.discontinuities === undefined
        ? {}
        : { discontinuities: playback.discontinuities }),
    });
    return { from, continuous: classified.value?.boundary === "continuous" };
  });
  return {
    time: sample.time,
    fromSeconds: Math.max(0, from),
    continuous,
    place: sample.place,
    layers: layersAt,
    geometry,
    limits: SETTLED_MOTION_LIMITS,
    ...(props.straying === undefined ? {} : { straying: props.straying }),
  };
}
