import type {
  IAutoMovieFilmStack,
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IPlanDrawPictureResult } from "./IPlanDrawPictureResult";
import { drawLayer } from "./drawLayer";
import { nameUnplacedShot } from "./nameUnplacedShot";
import { pictureLayers } from "./pictureLayers";
import { readProductionPicture } from "./readProductionPicture";

/**
 * Choose the shown layer by weight, taking live on a tie.
 *
 * Use the live entry outside a transition, and also inside one for a subject
 * without `seekShot`, which cannot place the other shot. {@link nameUnplacedShot}
 * names what is left out. The colour of a gap under clips that are not opaque is
 * the picture's backdrop.
 */
export function planDrawPicture(
  name: string,
  scene: Pick<IAutoMovieRenderDrawScene, "production" | "cut" | "seekShot"> & Partial<Pick<IAutoMovieRenderDrawScene, "scene">>,
  seconds: number,
): IPlanDrawPictureResult {
  const { production } = scene;
  if (!production) {
    if (scene.cut)
      nameUnplacedShot(scene, "cut", `"${name}" is drawn on the clock of the film alone, because its cut came without the production that it cuts.`);
    return { layers: null, shown: null, placed: null };
  }
  const { picture, live, shown }: ReturnType<typeof readProductionPicture> =
    readProductionPicture(production, seconds);
  if (picture.type === "gap")
    return { filler: picture.filler, layers: null, shown: null, placed: null };
  if (picture.type === "play")
    return { layers: null, shown: null, placed: drawLayer(production, picture, live, 1) };
  const filler: IAutoMovieFilmStack["filler"] = picture.type === "stack"
    ? picture.filler
    : undefined;
  const layers: AutoMovieRenderDraw.ILayer[] = picture.type === "blend"
    ? [
        drawLayer(production, picture.outgoing, live, picture.weights[0]),
        drawLayer(production, picture.incoming, live, picture.weights[1]),
      ]
    : picture.layers.map(
        ({ layer, weight, window }): AutoMovieRenderDraw.ILayer =>
          drawLayer(production, layer, live, weight, window),
      );
  const placed: AutoMovieRenderDraw.ILayer =
    layers[pictureLayers(picture).findIndex(
      ({ entryId }): boolean => entryId === shown,
    )]!;
  const other: IAutoMoviePlaybackLayer | undefined = layers.find((
    layer,
  ): boolean =>
    !layer.live && (layer.weight > 0 || layer === placed));
  if (!scene.seekShot && other) {
    nameUnplacedShot(
      scene,
      other.shot,
      `"${name}" supplies no seekShot, so the shot "${other.shot}" is left out of every transition and mix, which show the live shot alone.`,
    );
    const alone: IAutoMoviePlaybackLayer | undefined = layers.find(
      ({ live: at }): boolean => at,
    );
    return {
      layers: null,
      shown: null,
      placed: alone ? { ...alone, weight: 1 } : null,
    };
  }
  // What the clips leave of a black gap is the black of a fade. Any other colour
  // is a source of its own, with exactly the rest of the weight. A clip in a
  // window lies over the gap and takes no weight from it.
  const coloured: boolean = !!filler &&
    filler.weight > 0 &&
    (filler.filler.r > 0 ||
    filler.filler.g > 0 ||
    filler.filler.b > 0);
  return {
    ...(coloured && { backdrop: {
      type: "color" as const, color: { ...filler!.filler },
      weight: Math.max(0, 1 - layers.reduce(
        (sum, { weight, window }): number => window ? sum : sum + weight, 0)),
    } }),
    layers, shown: placed, placed,
  };
}
