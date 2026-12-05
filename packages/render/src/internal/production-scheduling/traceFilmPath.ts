import type {
  IAutoMoviePathFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieRenderMotionTrailSource } from "../../draw/IAutoMovieRenderMotionTrailSource";
import { prepareMotionTrailRoute } from "../draw-session/prepareMotionTrailRoute";
import { MAXIMUM_INSPECTION_TRAIL_SAMPLES } from "../diagnostic-overlays/MAXIMUM_INSPECTION_TRAIL_SAMPLES";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";

/**
 * Read a film's baked path walks as the authored source of its motion trails.
 *
 * Each walk names the node its locomotion moves and the clock its clip runs on.
 * A trail sample of that node inside the clip reads the walk's route, requested
 * and effective pace, the baseline frame interpolated between its baked
 * keyframes and its gait phase. It reads only what the bake produced and places
 * no pose. A sample outside every walk reads nothing.
 *
 * A route longer than the trail sampler's 1,201 points keeps both ends and an
 * even subset between them.
 *
 * @param walks The production's baked path walks.
 * @returns The source `IAutoMovieRenderDrawScene.inspectMotionTrail` reads.
 */
export function traceFilmPath(
  walks: readonly IAutoMovieRenderFilmProduction.IPathWalk[],
): IAutoMovieRenderMotionTrailSource {
  // One immutable route per walk, so the sampler keeps one segment for it.
  const routes: readonly IRoutedWalk[] = walks.map(
    (walk: IAutoMovieRenderFilmProduction.IPathWalk): IRoutedWalk => ({
      walk,
      evidence: prepareMotionTrailRoute({
        id: walk.id,
        points: routePoints(walk.locomotion.frames),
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
          baseline: frameAt(frames, local),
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

interface IRoutedWalk {
  readonly walk: IAutoMovieRenderFilmProduction.IPathWalk;
  readonly evidence: ReturnType<typeof prepareMotionTrailRoute>;
}

function routePoints(
  frames: readonly IAutoMoviePathFrame[],
): IAutoMovieVector3[] {
  const count: number = Math.min(
    frames.length,
    MAXIMUM_INSPECTION_TRAIL_SAMPLES,
  );
  return Array.from(
    { length: count },
    (_: unknown, k: number): IAutoMovieVector3 => {
      const index: number =
        count === 1 ? 0 : Math.round((k * (frames.length - 1)) / (count - 1));
      const { x, y, z } = frames[index]!.position;
      return { x, y, z };
    },
  );
}

/**
 * Interpolate the baked baseline between the two keyframes around `time`.
 * Facing blends through the unit tangent rather than the yaw angle, which
 * would wrap at a half turn.
 */
function frameAt(
  frames: readonly IAutoMoviePathFrame[],
  time: number,
): IAutoMoviePathFrame {
  let low: number = 0;
  let high: number = frames.length - 1;
  while (high - low > 1) {
    const middle: number = (low + high) >> 1;
    if (frames[middle]!.time <= time) low = middle;
    else high = middle;
  }
  const a: IAutoMoviePathFrame = frames[low]!;
  const b: IAutoMoviePathFrame = frames[high]!;
  // The reader admits only a time inside the bake, and the search keeps
  // a.time <= time <= b.time, so the ratio already lies in [0, 1].
  const span: number = b.time - a.time;
  const t: number = span > 0 ? (time - a.time) / span : 0;
  function mix(p: number, q: number): number {
    return p + (q - p) * t;
  }
  const x: number = mix(a.tangent.x, b.tangent.x);
  const z: number = mix(a.tangent.z, b.tangent.z);
  const length: number = Math.hypot(x, z);
  // Opposite tangents cancel only at a reversal; keep the earlier facing there.
  const tangent: IAutoMovieVector3 =
    length > 0 ? { x: x / length, y: 0, z: z / length } : { ...a.tangent };
  return {
    time,
    position: {
      x: mix(a.position.x, b.position.x),
      y: mix(a.position.y, b.position.y),
      z: mix(a.position.z, b.position.z),
    },
    yawDeg: (Math.atan2(tangent.x, tangent.z) * 180) / Math.PI,
    tangent,
  };
}
