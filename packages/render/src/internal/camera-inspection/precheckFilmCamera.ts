import { readLayerTime } from "../draw-session/readProductionPicture";
import { productionTimeline } from "../production-scheduling/productionTimeline";
import type {
  IAutoMovieCameraError,
  IAutoMoviePlaybackEntry,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderFilm } from "../../film/IAutoMovieRenderFilm";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { placeDrawLayer } from "../draw-session/placeDrawLayer";
import { updateInspectionTransforms } from "../draw-session/updateInspectionTransforms";
import { countEncodedFrames } from "../encoded-timing/countEncodedFrames";
import { precheckCamera } from "./precheckCamera";
import { prepareFilmCameraTargets } from "./prepareFilmCameraTargets";

/** Sample a mounted production's existing camera and timed focus requirements. */
export async function precheckFilmCamera<Source>(
  name: string,
  film: IAutoMovieRenderFilm<Source>,
  options?: AutoMovieRenderInspectionCamera.IPrecheckOptions,
): Promise<IAutoMovieResult<AutoMovieRenderInspectionCamera.IPrecheckReport, IAutoMovieCameraError>> {
  const production: IAutoMovieRenderFilmProduction<Source> = await film.create();
  try {
    const width: number = film.width ?? 1280;
    const height: number = film.height ?? 720;
    const reader = production.playback?.production;
    const cut: IAutoMovieRenderDrawScene["cut"] = reader && productionTimeline(reader);
    const seekShot: IAutoMovieRenderFilmProduction<Source>["seekShot"] = production.seekShot?.bind(
      production,
    );
    const placement: IAutoMovieRenderDrawScene = {
      width, height, fps: film.fps, durationSeconds: film.durationSeconds,
      get scene(): IAutoMovieRenderDrawScene["scene"] { return production.scene; },
      get camera(): IAutoMovieRenderDrawScene["camera"] { return production.camera; },
      dispose: (): void => production.dispose(),
      ...(reader === undefined ? {} : { cut, production: reader }),
      seek: async (seconds: number): Promise<void> => production.seek(seconds),
      ...(seekShot === undefined ? {} : {
        seekShot: async (
          shot: string,
          local: number,
          filmTime: number,
        ): Promise<void> =>
          seekShot(shot, local, filmTime),
      }),
    };
    let targetsAt: ReturnType<typeof prepareFilmCameraTargets> | undefined;
    const entries: readonly IAutoMoviePlaybackEntry[] = cut?.entries ?? [
      { entry: 0, shot: name, start: 0, played: film.durationSeconds, offset: 0 },
    ];
    const shots: AutoMovieRenderInspectionCamera.IPrecheckShot[] = entries.map(
      (
        entry: IAutoMoviePlaybackEntry,
      ): AutoMovieRenderInspectionCamera.IPrecheckShot => ({
        id: entry.shot,
        from: entry.start,
        to: entry.start + entry.played,
        sample: async (
          filmTime: number,
        ): Promise<AutoMovieRenderInspectionCamera.IPrecheckSample> => {
          await placeDrawLayer(name, placement, entry, filmTime);
          // A focus reader may inspect world matrices or supply world bounds.
          // Settle them before that reader, as the capture host does.
          updateInspectionTransforms(placement);
          const local: number = reader ? readLayerTime(reader, entry.entry, filmTime) : filmTime;
          const { scene, camera }: IAutoMovieRenderFilmProduction<Source> = production;
          const index: number = countEncodedFrames(film.fps, filmTime);
          const sample: IAutoMovieRenderDrawScene.IPlacedSample = {
            scene, camera, width, height, mode: "capture",
            time: {
              filmTime,
              ...(index / film.fps === filmTime && filmTime < film.durationSeconds
                ? { outputFrame: index } : {}),
              shot: { path: entry.shot, time: local },
            },
          };
          targetsAt ??= prepareFilmCameraTargets(production);
          return { scene, camera, targets: targetsAt(sample) };
        },
      }),
    );
    return await precheckCamera({ ...options, shots }, true);
  } finally {
    production.dispose();
  }
}
