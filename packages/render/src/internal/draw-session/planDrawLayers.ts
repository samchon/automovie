import type { IAutoMoviePlaybackLayer } from "@automovie/interface";


import { planDrawPicture } from "./planDrawPicture";

/**
 * Plan outgoing and live transition layers in draw order.
 *
 * Return null for live-only placement, also of a subject without `seekShot`,
 * which cannot place an outgoing shot.
 */
export function planDrawLayers(
  name: string,
  scene: Parameters<typeof planDrawPicture>[1],
  seconds: number,
): IAutoMoviePlaybackLayer[] | null {
  return planDrawPicture(name, scene, seconds).layers;
}
