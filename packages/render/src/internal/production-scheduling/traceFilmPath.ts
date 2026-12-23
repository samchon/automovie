import type {
  IAutoMoviePathFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieRenderMotionTrailSource } from "../../draw/IAutoMovieRenderMotionTrailSource";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { prepareMotionTrailRoute } from "../draw-session/prepareMotionTrailRoute";
import type { IRoutedFilmWalk } from "./IRoutedFilmWalk";
import { interpolatePathFrame } from "./interpolatePathFrame";

/**
 * Read a film's baked path walks as the authored source of its motion trails.
 *
 * Each walk names the node its locomotion moves and the clock its clip runs on.
 * A trail sample of that node inside the clip reads the walk's route, requested
 * and effective pace, the baseline frame interpolated between its baked
 * keyframes and its gait phase. It reads only what the bake produced and places
 * no pose. A sample outside every walk reads nothing.
 *
 * A route holds the position of every baked keyframe.
 *
 * @param walks The production's baked path walks.
 * @returns The source `IAutoMovieRenderDrawScene.inspectMotionTrail` reads.
 */
export function traceFilmPath(
  walks: readonly IAutoMovieRenderFilmProduction.IPathWalk[],
): IAutoMovieRenderMotionTrailSource {
  // One immutable route per walk, so the sampler keeps one segment for it.
  const routes: readonly IRoutedFilmWalk[] = walks.map(
    (walk: IAutoMovieRenderFilmProduction.IPathWalk): IRoutedFilmWalk => ({
      walk,
      evidence: prepareMotionTrailRoute({
        id: walk.id,
        points: walk.locomotion.frames.map(
          ({ position: { x, y, z } }: IAutoMoviePathFrame): IAutoMovieVector3 => ({ x, y, z }),
        ),
        requestedSpeed: walk.requestedSpeed,
        effectiveSpeed: walk.locomotion.speed,
      }),
    }),
  );
  return {
    read(
      sample: IAutoMovieRenderMotionTrailSource.ISample,
    ): IAutoMovieRenderMotionTrailSource.IObservation | undefined {
      for (const { walk, evidence } of routes) {
        if (walk.path !== sample.path) continue;
        const clock: number | undefined =
          walk.shot === undefined
            ? sample.time.filmTime
            : sample.time.shot?.path === walk.shot
              ? sample.time.shot.time
              : undefined;
        if (clock === undefined) continue;
        const frames: readonly IAutoMoviePathFrame[] = walk.locomotion.frames;
        const local: number = clock - walk.startSeconds;
        const duration: number = frames[frames.length - 1]!.time;
        if (local < frames[0]!.time || local > duration) continue;
        return {
          ...evidence,
          baseline: interpolatePathFrame(frames, local),
          // A single-keyframe bake has no cycle to be part of.
          ...(duration > 0
            ? { phase: ((local / duration) * walk.locomotion.cycles) % 1 }
            : {}),
        };
      }
      return undefined;
    },
  };
}
