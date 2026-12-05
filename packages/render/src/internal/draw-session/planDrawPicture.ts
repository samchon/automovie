import { AutoMovieEnginePlayback } from "@automovie/engine";
import type { IAutoMoviePlaybackLayer } from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IPlanDrawPictureResult } from "./IPlanDrawPictureResult";
import { planDrawLayers } from "./planDrawLayers";

/**
 * Choose the shown layer by weight, taking live on a tie.
 *
 * Use the live entry outside a transition. A required outgoing placement
 * refuses a subject without `seekShot`.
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
