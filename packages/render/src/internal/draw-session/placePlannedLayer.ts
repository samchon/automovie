import type { IAutoMoviePlaybackLayer } from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";

/** Place the selected layer of a checked picture at its own planning instant. */
export function placePlannedLayer(
  scene: Pick<IAutoMovieRenderDrawScene, "seek" | "seekShot" | "production">,
  layer: IAutoMoviePlaybackLayer | null,
  seconds: number,
): Promise<void> {
  return layer === null || layer.live
    ? scene.seek(seconds)
    : scene.seekShot!(
        layer.shot,
        layer.time,
        seconds,
        scene.production?.playId(layer.entry, layer.shot),
      );
}
