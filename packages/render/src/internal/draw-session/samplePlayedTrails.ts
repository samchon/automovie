import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionRequest,
  IAutoMovieInspectionTrail,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { sampleInspectionTrails } from "../diagnostic-overlays/sampleInspectionTrails";
import { planInspectionTrailTimes } from "../inspection-identity/planInspectionTrailTimes";
import { MAXIMUM_PATTERNS } from "./MAXIMUM_PATTERNS";
import { placePlannedLayer } from "./placePlannedLayer";
import { planDrawPicture } from "./planDrawPicture";
import { readMotionTrailSample } from "./readMotionTrailSample";

/**
 * Sample bounded world-origin trails for the paths matching the drawn pose.
 * Each time uses the entry the film picture actually shows. Entry changes,
 * declared playback breaks and missing samples separate segments. An object
 * or ancestor change also starts a segment unless the producer authorizes the
 * same supported origin within that occurrence. Positions are sampled world
 * metres. Stationary segments describe only sampled positions. With
 * `inspectMotionTrail`, each sample can also carry the source route, exact
 * shot clock, placed forward, delivery-camera projection and selected support
 * observation. Changes in route or support identity split segments.
 *
 * An empty trail request takes no placements. Invalid time or more than 16
 * patterns rejects before placement, and more than 64 selected paths rejects
 * before sampling. Selection first places the drawn second; sampling then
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
  if (request.trail.length > MAXIMUM_PATTERNS)
    throw new Error(
      "A trail can request at most " + MAXIMUM_PATTERNS + " path patterns",
    );
  const times: number[] = planInspectionTrailTimes({
    request,
    seconds,
    durationSeconds: scene.durationSeconds,
  });
  const producer = scene.inspectMotionTrail;
  const {
    production,
    trailDiscontinuities,
  }: IAutoMovieRenderDrawScene<never> = scene;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const interrupted =
    production === undefined ||
    trailDiscontinuities === undefined ||
    trailDiscontinuities.length === 0
      ? undefined
      : (before: number, after: number): boolean => {
          const relation =
            compiler.film.boundary({
              production,
              before,
              after,
              discontinuities: trailDiscontinuities,
            });
          const boundary = relation.value?.boundary;
          return boundary !== "continuous";
        };
  let rate: IAutoMovieProductionFrameRate | null = null;
  let time: IAutoMovieInspectionDiagnostics.ITime;
  let entryIndex: number | null = null;
  async function seek(at: number): Promise<number | null> {
    const plan = planDrawPicture(name, scene, at);
    await placePlannedLayer(scene, plan.placed, at);
    entryIndex = plan.placed?.entry ?? null;
    if (producer !== undefined && rate !== null) {
      const entry = plan.placed;
      const index: number | null = at === 0 ? 0 :
        compiler.film.clock.frameCount(at, rate, "exact").value;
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
      const aspect: number = scene.width / scene.height;
      if (scene.camera.aspect !== aspect) {
        scene.camera.aspect = aspect;
        scene.camera.updateProjectionMatrix();
      }
      scene.camera.updateWorldMatrix(true, false);
    }
    return entryIndex;
  }
  try {
    if (producer !== undefined) {
      rate = production?.rate ?? compiler.film.clock.rate(scene.fps).value;
      if (!rate) throw new RangeError("Invalid presentation rate");
    }
    await seek(seconds);
    if (current?.() === false) return [];
    return await sampleInspectionTrails({
      scene: scene.scene,
      patterns: request.trail,
      times,
      seek,
      ...(interrupted === undefined ? {} : { interrupted }),
      ...(producer === undefined
        ? {}
        : {
            inspect: (path, object, origin) => {
              const query = { time, entry: entryIndex, path, object };
              return readMotionTrailSample(
                scene,
                query,
                origin,
                producer.read(query),
              );
            },
          }),
      ...(current === undefined ? {} : { current }),
    });
  } finally {
    compiler.close();
  }
}
