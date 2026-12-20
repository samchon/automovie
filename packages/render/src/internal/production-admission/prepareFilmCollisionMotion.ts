import { withFrameGrid } from "../encoded-timing/withFrameGrid";
import { classifyBoundary } from "../production-scheduling/classifyBoundary";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IInspectFilmProductionProps } from "./IInspectFilmProductionProps";
import { PLACED_MOTION_LIMITS } from "./PLACED_MOTION_LIMITS";

/**
 * Prepares collision observation between consecutive output instants.
 *
 * Cuts and declared breaks end continuity. The subject must place synchronously.
 */
export function prepareFilmCollisionMotion(
  props: Pick<IInspectFilmProductionProps, "geometry" | "fps"> & {
    readonly production: Pick<
      IInspectFilmProductionProps["production"],
      "playback"
    >;
    readonly sample: Pick<
      IInspectFilmProductionProps["sample"],
      "time" | "mode" | "place"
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
  const from: number = withFrameGrid(playback?.production.rate ?? fps, (grid) => {
    const index: number = sample.time.outputFrame ?? grid.frame(seconds, "ceiling");
    return index === 0 ? -1 : grid.seconds(index - 1);
  });
  const classified: ReturnType<
    typeof classifyBoundary
  > | null =
    playback === undefined || from < 0
      ? null
      : classifyBoundary({
          production: playback.production,
          before: from,
          after: seconds,
          ...(playback.discontinuities === undefined
            ? {}
            : { discontinuities: playback.discontinuities }),
        });
  const relation: string =
    classified === null
      ? "continuous"
      : (classified.value?.boundary ?? "unavailable");
  return {
    time: sample.time,
    fromSeconds: Math.max(0, from),
    continuous: relation === "continuous",
    place: sample.place,
    layers: layersAt,
    geometry,
    limits: PLACED_MOTION_LIMITS[sample.mode],
  };
}
