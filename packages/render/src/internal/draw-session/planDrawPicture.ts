import type { IAutoMoviePlaybackLayer } from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IPlanDrawPictureResult } from "./IPlanDrawPictureResult";
import { drawLayer } from "./drawLayer";
import { pictureLayers } from "./pictureLayers";
import { readProductionPicture } from "./readProductionPicture";

/**
 * Choose the shown layer by weight, taking live on a tie.
 *
 * Use the live entry outside a transition. A required outgoing placement
 * refuses a subject without `seekShot`.
 */
export function planDrawPicture(
  name: string,
  scene: Pick<IAutoMovieRenderDrawScene, "production" | "cut" | "seekShot">,
  seconds: number,
): IPlanDrawPictureResult {
  const { production } = scene;
  if (!production) {
    if (scene.cut) throw new Error(`Subject "${name}" supplied a cut without a production reader`);
    return { layers: null, shown: null, placed: null };
  }
  const { picture, live, shown }: ReturnType<typeof readProductionPicture> =
    readProductionPicture(production, seconds);
  if (picture.type === "gap") return { filler: picture.filler, layers: null, shown: null, placed: null };
  if (picture.type === "play")
    return { layers: null, shown: null, placed: drawLayer(production, picture, live, 1) };
  const layers: IAutoMoviePlaybackLayer[] = picture.type === "blend"
    ? [
        drawLayer(production, picture.outgoing, live, picture.weights[0]),
        drawLayer(production, picture.incoming, live, picture.weights[1]),
      ]
    : picture.layers.map(({ layer, weight }): IAutoMoviePlaybackLayer =>
        drawLayer(production, layer, live, weight));
  const placed: IAutoMoviePlaybackLayer =
    layers[pictureLayers(picture).findIndex(({ entryId }): boolean => entryId === shown)]!;
  const other: IAutoMoviePlaybackLayer | undefined = layers.find((layer): boolean =>
    !layer.live && (layer.weight > 0 || layer === placed));
  if (!scene.seekShot && other)
    throw new Error(
      `Subject "${name}" draws a ${picture.type === "blend" ? picture.kind : "mix of overlapping blends"} into sequence entry ${layers.at(-1)!.entry} at ${seconds} s, but supplies no seekShot to place the outgoing shot "${other.shot}"`,
    );
  return { layers, shown: placed, placed };
}
