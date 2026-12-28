import type {
  IAutoMovieFilmFrameClock,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionRequest,
  IAutoMovieInspectionTrail,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderMotionTrailSource } from "../../draw/IAutoMovieRenderMotionTrailSource";
import type { IAutoMovieRenderTrailChannel } from "../../draw/IAutoMovieRenderTrailChannel";
import { prepareCameraCopy } from "../camera-inspection/prepareCameraCopy";
import { statelessFilm } from "../compiler-services/statelessFilm";
import { statelessFilmClock } from "../compiler-services/statelessFilmClock";
import type { IKeptTrailMoments } from "../diagnostic-overlays/IKeptTrailMoments";
import { sampleInspectionTrails } from "../diagnostic-overlays/sampleInspectionTrails";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { planInspectionTrailTimes } from "../inspection-identity/planInspectionTrailTimes";
import { placePlannedLayer } from "./placePlannedLayer";
import { planDrawPicture } from "./planDrawPicture";
import { readMotionTrailSample } from "./readMotionTrailSample";
import { selectTrailChannels } from "./selectTrailChannels";

/**
 * Prepare the trails of one subject for several drawn seconds. What a
 * sampling read of a tick is kept while the window holds that tick, and the
 * followed paths, the production, the channels and the picture's shape stay,
 * so the next drawn second places itself and the ticks that enter the window.
 *
 * @returns Samples the trails around a drawn second. An empty trail request
 *   takes no placements, and an invalid time rejects before placement. The
 *   caller must place the drawn second again before observing or painting it.
 *   An optional current check stops obsolete work between placements and
 *   discards its results.
 */
export function preparePlayedTrails(
  name: string,
  scene: IAutoMovieRenderDrawScene<never>,
): (
  request: IAutoMovieInspectionRequest,
  seconds: number,
  current?: () => boolean,
) => Promise<IAutoMovieInspectionTrail[]> {
  const kept: IKeptTrailMoments = { paths: "", moments: new Map() };
  let read: readonly unknown[] = [];
  return async (
    request: IAutoMovieInspectionRequest,
    seconds: number,
    current?: () => boolean,
  ): Promise<IAutoMovieInspectionTrail[]> => {
    if (request.trail.length === 0 || current?.() === false) return [];
    clearDrawFaults(scene.scene, "trail-channel");
    const times: number[] = planInspectionTrailTimes({
      request,
      seconds,
      durationSeconds: scene.durationSeconds,
    });
    const {
      production,
      trailDiscontinuities,
      motionTrails: source,
    }: IAutoMovieRenderDrawScene<never> = scene;
    const shape: number = scene.width / scene.height;
    const reads: readonly unknown[] = [production, source, shape];
    if (reads.some((value: unknown, k: number): boolean => value !== read[k]))
      kept.moments.clear();
    read = reads;
    const registered: Map<string, readonly IAutoMovieRenderTrailChannel[]> =
      new Map();
    function channelsOf(path: string): readonly IAutoMovieRenderTrailChannel[] {
      let channels: readonly IAutoMovieRenderTrailChannel[] | undefined =
        registered.get(path);
      if (channels === undefined) {
        channels = selectTrailChannels(
          scene.scene,
          source?.channels ?? [],
          path,
        );
        registered.set(path, channels);
      }
      return channels;
    }
    const frameClock: IAutoMovieFilmFrameClock = statelessFilmClock();
    const boundary =
      production === undefined ||
      trailDiscontinuities === undefined ||
      trailDiscontinuities.length === 0
        ? undefined
        : statelessFilm().boundary;
    const interrupted =
      boundary === undefined || production === undefined || trailDiscontinuities === undefined
        ? undefined
        : (before: number, after: number): boolean => {
            const relation = boundary({
              production,
              before,
              after,
              discontinuities: trailDiscontinuities,
            });
            const kind = relation.value?.boundary;
            return kind !== "continuous";
          };
    const rate: IAutoMovieProductionFrameRate | null =
      production?.rate ?? frameClock.rate(scene.fps).value;
    if (!rate) throw new RangeError("Invalid presentation rate");
    const clock: IAutoMovieProductionFrameRate = rate;
    let time: IAutoMovieInspectionDiagnostics.ITime = { filmTime: seconds };
    let entryIndex: number | null = null;
    // The delivery camera of each placement, in the shape of the raster.
    const copy: ReturnType<typeof prepareCameraCopy> = prepareCameraCopy();
    let camera: THREE.Camera = scene.camera;
    async function seek(at: number): Promise<number | null> {
      const plan = planDrawPicture(name, scene, at);
      await placePlannedLayer(scene, plan.placed, at);
      entryIndex = plan.placed?.entry ?? null;
      const entry = plan.placed;
      const index: number | null =
        at === 0 ? 0 : frameClock.frameCount(at, clock, "exact").value;
      time = {
        filmTime: at,
        ...(index !== null && at < scene.durationSeconds
          ? { outputFrame: index }
          : {}),
        ...(entry === null
          ? {}
          : {
              shot: {
                path: entry.shot,
                time: entry.time,
              },
            }),
      };
      camera = copy(scene.camera, shape);
      return entryIndex;
    }
    const scope: number | null = await seek(seconds);
    if (current?.() === false) return [];
    return await sampleInspectionTrails({
      scene: scene.scene,
      patterns: request.trail,
      times,
      seek,
      placed: { seconds, scope },
      kept,
      ...(interrupted === undefined ? {} : { interrupted }),
      inspect: (path, object, origin) => {
        const query: IAutoMovieRenderMotionTrailSource.ISample = {
          time,
          entry: entryIndex,
          path,
          object,
        };
        return readMotionTrailSample(
          { scene: scene.scene, camera },
          query,
          origin,
          channelsOf(path),
          source?.continuity?.(query),
        );
      },
      ...(current === undefined ? {} : { current }),
    });
  };
}
