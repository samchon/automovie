import type {
  IAutoMovieCameraError,
  IAutoMoviePlaybackEntry,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderFilm } from "../../film/IAutoMovieRenderFilm";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { statelessFilmClock } from "../compiler-services/statelessFilmClock";
import { placeDrawLayer } from "../draw-session/placeDrawLayer";
import { readLayerTime } from "../draw-session/readLayerTime";
import { updateInspectionTransforms } from "../draw-session/updateInspectionTransforms";
import type { IFilmBodies } from "../production-scheduling/IFilmBodies";
import { listStagedPlays } from "../production-scheduling/listStagedPlays";
import { prepareFilmBodies } from "../production-scheduling/prepareFilmBodies";
import { productionTimeline } from "../production-scheduling/productionTimeline";
import { readFilmRaster } from "../production-scheduling/readFilmRaster";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { precheckCamera } from "./precheckCamera";
import { prepareFilmCameraTargets } from "./prepareFilmCameraTargets";

/** Sample a mounted production's existing camera and timed focus requirements. */
export async function precheckFilmCamera(
  name: string,
  film: IAutoMovieRenderFilm,
  options?: AutoMovieRenderInspectionCamera.IPrecheckOptions,
): Promise<IAutoMovieResult<AutoMovieRenderInspectionCamera.IPrecheckReport, IAutoMovieCameraError>> {
  const production: IAutoMovieRenderFilmProduction = await film.create();
  let checked: Awaited<ReturnType<typeof precheckCamera>>;
  try {
    const { width, height }: ReturnType<typeof readFilmRaster> =
      readFilmRaster(film);
    const reader = production.playback?.production;
    const clock = statelessFilmClock();
    const rate = reader?.rate ?? clock.rate(film.fps).value;
    if (!rate) throw new RangeError("Invalid precheck frame rate");
    const layout = reader?.layout;
    const cut: IAutoMovieRenderDrawScene["cut"] = layout &&
      productionTimeline(layout);
    const seekShot: IAutoMovieRenderFilmProduction["seekShot"] = production.seekShot?.bind(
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
    const staged = reader && listStagedPlays(reader, layout);
    const bodies: IFilmBodies | undefined = reader &&
      prepareFilmBodies(reader, production.playback?.bodies?.bind(production.playback), layout, undefined, staged);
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
        to: layout ? layout.entries[entry.entry]!.activeEnd : film.durationSeconds,
        sample: async (
          filmTime: number,
        ): Promise<AutoMovieRenderInspectionCamera.IPrecheckSample> => {
          await placeDrawLayer(name, placement, reader ? entry : null, filmTime);
          const entryId: string | null = layout ? layout.entries[entry.entry]!.entryId : null;
          const local: number = reader && entryId !== null ? readLayerTime(reader, entryId, filmTime) : filmTime;
          bodies?.place(filmTime, { shot: entry.shot, time: local, ...(entryId === null ? {} : { entryId }) });
          // A focus reader may inspect world matrices or supply world bounds.
          // Settle them before that reader, as the capture host does.
          updateInspectionTransforms(placement);
          const { scene, camera }: IAutoMovieRenderFilmProduction = production;
          const index: number | null = filmTime === 0 ? 0 : clock.frameCount(filmTime, rate, "exact").value;
          const sample: IAutoMovieRenderDrawScene.IPlacedSample = {
            scene, camera, width, height, mode: "capture",
            time: {
              filmTime,
              ...(index !== null && filmTime < film.durationSeconds
                ? { outputFrame: index } : {}),
              shot: { path: entry.shot, time: local },
            },
          };
          targetsAt ??= prepareFilmCameraTargets(production, staged);
          return { scene, camera, targets: targetsAt(sample, entryId) };
        },
      }),
    );
    checked = await precheckCamera(
      { ...options, rate: options?.rate ?? film.fps, shots },
      true,
    );
  } catch (error) {
    return restoreRenderModeState([(): void => production.dispose()], {
      error,
    });
  }
  production.dispose();
  return checked;
}
