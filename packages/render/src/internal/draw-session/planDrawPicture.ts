import { AutoMovieEnginePlayback } from "@automovie/engine";
import type { IAutoMoviePlaybackLayer } from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IPlanDrawPictureResult } from "./IPlanDrawPictureResult";
import { planDrawLayers } from "./planDrawLayers";

/**
 * Plan a picture's layers, the layer shown most (greater weight, live on a
 * tie), and the entry used for placement. Outside a transition, the shown
 * layer is null; placement uses the live entry at the second, or null when
 * there is no cut. Draw pages, capture and Viewer use this same plan so the
 * picture and its records follow the same shot.
 *
 * Throws the missing-seekShot error from planLayers when an outgoing shot
 * cannot be placed.
 *
 * @param name The subject's name, included in placement errors.
 * @param scene The subject's sequence, cut and optional seekShot.
 * @param seconds The second drawn on the playback clock.
 * @returns The transition layers, shown layer and placed entry.
 */
export function planDrawPicture(
  name: string,
  scene: Pick<IAutoMovieRenderDrawScene, "sequence" | "cut" | "seekShot">,
  seconds: number,
): IPlanDrawPictureResult {
  const layers: IAutoMoviePlaybackLayer[] | null = planDrawLayers(
    name,
    scene,
    seconds,
  );
  const shown: IAutoMoviePlaybackLayer | null =
    layers === null
      ? null
      : AutoMovieEnginePlayback.playbackShownLayer(layers);
  return {
    layers,
    shown,
    placed:
      shown ??
      (scene.cut === undefined
        ? null
        : AutoMovieEnginePlayback.playbackEntryAt(scene.cut.entries, seconds)),
  };
}
