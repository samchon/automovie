import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";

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
): AutoMovieRenderDraw.ILayer[] | null {
  return planDrawPicture(name, scene, seconds).layers;
}
