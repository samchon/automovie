import type { IAutoMovieFilmStack, IAutoMoviePlaybackLayer } from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IPlanDrawPictureResult } from "./IPlanDrawPictureResult";
import { drawLayer } from "./drawLayer";
import { pictureLayers } from "./pictureLayers";
import { readProductionPicture } from "./readProductionPicture";

/**
 * Choose the shown layer by weight, taking live on a tie.
 *
 * Use the live entry outside a transition. A required outgoing placement
 * refuses a subject without `seekShot`. The colour of a gap under clips that
 * are not opaque is the picture's backdrop.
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
  const filler: IAutoMovieFilmStack["filler"] = picture.type === "stack" ? picture.filler : undefined;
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
      `Subject "${name}" draws a ${picture.type === "blend" ? picture.kind : "mix of several pictures"} into sequence entry ${layers.at(-1)!.entry} at ${seconds} s, but supplies no seekShot to place the outgoing shot "${other.shot}"`,
    );
  // What the clips leave of a black gap is the black of a fade. Any other colour
  // is a source of its own, with exactly the rest of the weight.
  const coloured: boolean = !!filler && filler.weight > 0 && (filler.filler.r > 0 || filler.filler.g > 0 || filler.filler.b > 0);
  return {
    ...(coloured && { backdrop: {
      type: "color" as const, color: { ...filler!.filler },
      weight: Math.max(0, 1 - layers.reduce((sum, { weight }): number => sum + weight, 0)),
    } }),
    layers, shown: placed, placed,
  };
}
