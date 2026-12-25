import type {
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
import type { IStatelessCompilerFilm } from "../compiler-services/IStatelessCompilerFilm";
import { statelessFilm } from "../compiler-services/statelessFilm";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { sampleInspectionTrails } from "../diagnostic-overlays/sampleInspectionTrails";
import { planInspectionTrailTimes } from "../inspection-identity/planInspectionTrailTimes";
import { placePlannedLayer } from "./placePlannedLayer";
import { planDrawPicture } from "./planDrawPicture";
import { readMotionTrailSample } from "./readMotionTrailSample";
import { selectTrailChannels } from "./selectTrailChannels";

/**
 * Sample world-origin trails for the paths matching the drawn pose.
 * Each time uses the entry the film picture actually shows. Entry changes,
 * declared playback breaks and missing samples separate segments. An object
 * or ancestor change also starts a segment unless the producer authorizes the
 * same supported origin within that occurrence. Positions are sampled world
 * metres. Stationary segments describe only sampled positions. Each sample
 * carries its exact shot clock and its delivery-camera projection. With
 * `motionTrails`, a trail also carries every channel registered for its path,
 * and changes in what the object does or in its support split segments.
 *
 * An empty trail request takes no placements. Invalid time rejects before
 * placement. Selection first places the drawn second; sampling then
 * shares one awaited placement across paths at each planned second. The
 * caller must place the drawn second again before observing or painting it.
 * An optional current check stops obsolete work between placements and
 * discards its results.
 */
export async function samplePlayedTrails(
  name: string,
  scene: IAutoMovieRenderDrawScene<never>,
  request: IAutoMovieInspectionRequest,
  seconds: number,
  current?: () => boolean,
): Promise<IAutoMovieInspectionTrail[]> {
  if (request.trail.length === 0 || current?.() === false) return [];
  clearDrawFaults(scene.scene, "trail-channel");
  const times: number[] = planInspectionTrailTimes({
    request,
    seconds,
    durationSeconds: scene.durationSeconds,
  });
  const source: IAutoMovieRenderMotionTrailSource | undefined =
    scene.motionTrails;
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
  const {
    production,
    trailDiscontinuities,
  }: IAutoMovieRenderDrawScene<never> = scene;
  const film: IStatelessCompilerFilm = statelessFilm();
  const interrupted =
    production === undefined ||
    trailDiscontinuities === undefined ||
    trailDiscontinuities.length === 0
      ? undefined
      : (before: number, after: number): boolean => {
          const relation =
            film.boundary({
              production,
              before,
              after,
              discontinuities: trailDiscontinuities,
            });
          const boundary = relation.value?.boundary;
          return boundary !== "continuous";
        };
  const rate: IAutoMovieProductionFrameRate | null =
    production?.rate ?? film.clock.rate(scene.fps).value;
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
    const index: number | null = at === 0
      ? 0
      : film.clock.frameCount(at, clock, "exact").value;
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
    camera = copy(scene.camera, scene.width / scene.height);
    return entryIndex;
  }
  await seek(seconds);
  if (current?.() === false) return [];
  return await sampleInspectionTrails({
    scene: scene.scene,
    patterns: request.trail,
    times,
    seek,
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
}
