import type { IAutoMoviePlaybackEntry } from "@automovie/interface";
import type { Object3D } from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderFilm } from "../../film/IAutoMovieRenderFilm";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { AutoMovieRenderInspectionCamera } from "../../scene/AutoMovieRenderInspectionCamera";
import { readRenderInspectionEntityPath } from "../inspection-identity/readRenderInspectionEntityPath";
import { precheckCamera } from "./precheckCamera";

/** Sample a mounted production's existing camera and timed focus requirements. */
export async function precheckFilmCamera<Source>(
  name: string,
  film: IAutoMovieRenderFilm<Source>,
  options?: AutoMovieRenderInspectionCamera.IPrecheckOptions,
): Promise<AutoMovieRenderInspectionCamera.IPrecheckResult> {
  const production: IAutoMovieRenderFilmProduction<Source> = await film.create();
  try {
    const width: number = film.width ?? 1280;
    const height: number = film.height ?? 720;
    const entries: readonly IAutoMoviePlaybackEntry[] = production.playback?.timeline.entries ?? [
      { entry: 0, shot: name, start: 0, played: film.durationSeconds, offset: 0 },
    ];
    const shots: AutoMovieRenderInspectionCamera.IPrecheckShot[] = entries.map(
      (entry: IAutoMoviePlaybackEntry): AutoMovieRenderInspectionCamera.IPrecheckShot => ({
        id: entry.shot,
        from: entry.start,
        to: entry.start + entry.played,
        sample: async (filmTime: number): Promise<AutoMovieRenderInspectionCamera.IPrecheckSample> => {
          const local: number = entry.offset + (filmTime - entry.start) * (entry.playbackRate ?? 1);
          if (production.seekShot === undefined || production.playback === undefined)
            await production.seek(filmTime);
          else await production.seekShot(entry.shot, local, filmTime);
          const { scene, camera }: IAutoMovieRenderFilmProduction<Source> = production;
          if (camera.aspect !== width / height) {
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
          }
          const sample: IAutoMovieRenderDrawScene.IPlacedSample = {
            scene, camera, width, height, mode: "capture",
            time: { filmTime, shot: { path: entry.shot, time: local } },
          };
          const targets: readonly AutoMovieRenderInspectionCamera.IObservePlacedRequirement[] =
            production.inspectionCamera?.(sample).targets ??
            (production.performance?.bodies ?? []).map(({ id }): AutoMovieRenderInspectionCamera.IObservePlacedRequirement => {
              const target: Object3D | undefined = scene.getObjectByName(id) ?? scene.getObjectByName(`actor.${id}`);
              const path: string = target === undefined ? id : readRenderInspectionEntityPath({ root: scene, object: target });
              return { path, target };
            });
          return { scene, camera, targets };
        },
      }),
    );
    return await precheckCamera({ ...options, shots });
  } finally {
    production.dispose();
  }
}
