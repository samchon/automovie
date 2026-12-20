import type {
  IAutoMovieSequenceDisplay,
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { nextDrawBelow } from "./nextDrawBelow";

import { readLayerTime, readProductionPicture } from "./readProductionPicture";

/**
 * Place a film layer on its own entry clock.
 *
 * Use `seek` within the live span and `seekShot` for handles. Without
 * `seekShot`, hold the nearest live second when outside the span.
 */
export async function placeDrawLayer(
  name: string,
  scene: Pick<IAutoMovieRenderDrawScene, "production" | "cut" | "seek" | "seekShot">,
  layer: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null,
  seconds: number,
): Promise<void> {
  if (layer === null) return scene.seek(seconds);
  const { production } = scene;
  if (!production) {
    if (scene.cut) throw new Error(`Subject "${name}" supplied a cut without a production reader`);
    return scene.seek(seconds);
  }
  const entry: IAutoMovieSequenceDisplay.IEntry | undefined = production.layout.entries[layer.entry];
  if (entry?.type !== "play" || entry.play.shotId !== layer.shot)
    throw new Error(
      `Subject "${name}" has no sequence entry ${layer.entry} to place the shot "${layer.shot}" as`,
    );
  if (seconds >= 0 && seconds <= production.duration &&
    readProductionPicture(production, seconds).live === entry.entryId)
    return scene.seek(seconds);
  if (scene.seekShot)
    return scene.seekShot(layer.shot, readLayerTime(production, layer.entry, seconds), seconds);
  return scene.seek(seconds < entry.start ? entry.start : nextDrawBelow(entry.end));
}
