import type { IAutoMoviePlaybackLayer } from "@automovie/interface";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import type { IPlanDrawPictureResult } from "./IPlanDrawPictureResult";
import { placeDrawLayer } from "./placeDrawLayer";
import { placePlannedLayer } from "./placePlannedLayer";
import { planDrawPicture } from "./planDrawPicture";

/**
 * Bind one admitted picture's entry clocks to its immutable edit. Index the
 * occurrences once, keeping the clock values independent of the layers handed
 * to the compositor. An entry identifies each occurrence of a repeated shot.
 * Preparation takes linear space and time in the number of layers. A placement
 * at this second then needs one lookup and the subject's own seek.
 */
export function prepareDrawPicture(
  name: string,
  scene: Parameters<typeof placeDrawLayer>[1],
  seconds: number,
): AutoMovieRenderDraw.IPreparedPicture {
  const { production } = scene;
  const plan: IPlanDrawPictureResult = planDrawPicture(name, scene, seconds);
  let layers: Map<number, IAutoMoviePlaybackLayer> | undefined;
  if (plan.layers) {
    layers = new Map();
    for (const layer of plan.layers) layers.set(layer.entry, { ...layer });
  }
  const single: IAutoMoviePlaybackLayer | null =
    !layers && plan.placed ? { ...plan.placed } : null;
  return {
    plan,
    place: (layer, at) => {
      if (layer === null) return scene.seek(at);
      const checked: IAutoMoviePlaybackLayer | undefined =
        single?.entry === layer.entry ? single : layers?.get(layer.entry);
      if (
        checked?.shot === layer.shot &&
        Object.is(at, seconds) &&
        production === scene.production &&
        (checked.live || scene.seekShot !== undefined)
      )
        return placePlannedLayer(scene, checked, at);
      return placeDrawLayer(name, scene, layer, at);
    },
  };
}
