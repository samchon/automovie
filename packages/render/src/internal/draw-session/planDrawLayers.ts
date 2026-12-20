import type { IAutoMoviePlaybackLayer } from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";

import { planDrawPicture } from "./planDrawPicture";

/**
 * Plan outgoing and live transition layers in draw order.
 *
 * Return null for live-only placement. Refuse a required outgoing shot
 * without `seekShot`.
 */
export function planDrawLayers(
  name: string,
  scene: Pick<IAutoMovieRenderDrawScene, "production" | "cut" | "seekShot">,
  seconds: number,
): IAutoMoviePlaybackLayer[] | null {
  return planDrawPicture(name, scene, seconds).layers;
}
