import type { IAutoMoviePlaybackLayer } from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IPlanDrawPictureResult } from "./IPlanDrawPictureResult";
import { drawLayer } from "./drawLayer";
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
  const outgoing: IAutoMoviePlaybackLayer =
    drawLayer(production, picture.outgoing, live, picture.weights[0]);
  const incoming: IAutoMoviePlaybackLayer =
    drawLayer(production, picture.incoming, live, picture.weights[1]);
  const placed: IAutoMoviePlaybackLayer = picture.incoming.entryId === shown ? incoming : outgoing;
  const other: IAutoMoviePlaybackLayer = outgoing.live ? incoming : outgoing;
  if (!scene.seekShot && (other.weight > 0 || other === placed))
    throw new Error(
      `Subject "${name}" draws a ${picture.kind} into sequence entry ${incoming.entry} at ${seconds} s, but supplies no seekShot to place the outgoing shot "${other.shot}"`,
    );
  return { layers: [outgoing, incoming], shown: placed, placed };
}
