import type {
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";

import { readLayerTime } from "./readLayerTime";
import { readProductionPicture } from "./readProductionPicture";

/**
 * Place a film layer on its own entry clock.
 *
 * Use `seek` within the live span and require `seekShot` for handles.
 */
export async function placeDrawLayer(
  name: string,
  scene: Pick<IAutoMovieRenderDrawScene, "production" | "cut" | "seek" | "seekShot">,
  layer: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null,
  seconds: number,
): Promise<void> {
  if (layer === null) return scene.seek(seconds);
  const { production } = scene;
  if (!production)
    throw new Error(`Subject "${name}" cannot place a shot without a production reader`);
  const entryId = production.playId(layer.entry, layer.shot);
  if (entryId === undefined)
    throw new Error(
      `Subject "${name}" has no sequence entry ${layer.entry} to place the shot "${layer.shot}" as`,
    );
  if (seconds >= 0 && seconds <= production.duration) {
    const { live, picture } = readProductionPicture(production, seconds);
    if (live === entryId) return scene.seek(seconds);
    if (scene.seekShot && picture.type === "blend") {
      const other = picture.outgoing.entryId === live ? picture.incoming : picture.outgoing;
      if (other.entryId === entryId)
        return scene.seekShot(layer.shot, other.view.shotSecond, seconds);
    }
  }
  if (scene.seekShot)
    return scene.seekShot(layer.shot, readLayerTime(production, entryId, seconds), seconds);
  throw new Error(`Subject "${name}" requires seekShot to place "${layer.shot}" outside its live span`);
}
