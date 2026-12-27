import type {
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { nameUnplacedShot } from "./nameUnplacedShot";
import { pictureLayers } from "./pictureLayers";
import { readLayerTime } from "./readLayerTime";
import { readProductionPicture } from "./readProductionPicture";

/**
 * Place a film layer on its own entry clock.
 *
 * Use `seek` within the live span and `seekShot` for handles. A shot that the
 * subject cannot place there is replaced by what the film shows at that second,
 * and {@link nameUnplacedShot} names it.
 */
export async function placeDrawLayer(
  name: string,
  scene: Pick<IAutoMovieRenderDrawScene, "production" | "cut" | "seek" | "seekShot"> & Partial<Pick<IAutoMovieRenderDrawScene, "scene">>,
  layer: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null,
  seconds: number,
): Promise<void> {
  if (layer === null) return scene.seek(seconds);
  const { production } = scene;
  const entryId: string | undefined = production?.playId(
    layer.entry,
    layer.shot,
  );
  if (!production || entryId === undefined) {
    nameUnplacedShot(scene, layer.shot, production
      ? `The film of "${name}" has no entry ${layer.entry} that plays the shot "${layer.shot}". What the film shows at that second is drawn instead.`
      : `"${name}" has no production that plays the shot "${layer.shot}". The second of the film is drawn instead.`);
    return scene.seek(seconds);
  }
  if (seconds >= 0 && seconds <= production.duration) {
    const { live, picture } = readProductionPicture(production, seconds);
    if (live === entryId) return scene.seek(seconds);
    const other = pictureLayers(picture).find(
      (one): boolean => one.entryId === entryId,
    );
    if (scene.seekShot && other)
      return scene.seekShot(layer.shot, other.view.shotSecond, seconds, entryId);
  }
  if (scene.seekShot)
    return scene.seekShot(layer.shot, readLayerTime(production, entryId, seconds), seconds, entryId);
  nameUnplacedShot(
    scene,
    layer.shot,
    `"${name}" supplies no seekShot, so the shot "${layer.shot}" is not drawn outside its live span. What the film shows there is drawn instead.`,
  );
  return scene.seek(seconds);
}
