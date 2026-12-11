import { SCENE_FPS, SceneTake } from "@automovie/gallery";
import type { IPlaygroundComposition, IScene } from "@automovie/gallery";
import { TakeClient } from "../takes/TakeClient";
import { digestSceneComposition } from "./internal/scene-take-key/digestSceneComposition";

/**
 * Compute one take of a scene in the take worker, or read it from the page's
 * cache, at the scenes' rate. Every view of the take and the scene page's
 * timeline share the one computation.
 *
 * @param scene The scene's record; its composition must not be null.
 * @param take The take's index.
 * @param signal Aborted when the caller stops waiting.
 * @param preview Whether to sample the SDK's failed performance value.
 * @returns The take or the packages' refusal.
 * @throws {Error} When the scene has no composition or no such take, or the worker fails.
 */
export function computeSceneTake(
  scene: IScene,
  take: number,
  signal?: AbortSignal,
  preview?: boolean,
): Promise<TakeClient.Result> {
  const chosen: IScene.ITake | undefined = scene.takes[take];
  if (scene.composition === null || chosen === undefined)
    return Promise.reject(
      new Error(`The scene ${scene.id} has no composed take ${take}`),
    );
  // The key is the content of the composition the take performs, never the
  // scene's id: a saved address builds a new composition under one id, a
  // reloaded scene module rebuilds a record under its id, and a motion's trial
  // names its record after the motion. The key names the composition at the
  // scenes' rate, SCENE_FPS, only: a caller that takes another rate folds the
  // rate into its key.
  const composition: IPlaygroundComposition = SceneTake.apply(
    scene.composition,
    chosen,
  );
  return TakeClient.take(
    digestSceneComposition(composition),
    composition,
    SCENE_FPS,
    signal,
    preview,
  );
}
