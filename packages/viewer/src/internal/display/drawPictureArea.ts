import * as THREE from "three";

import type { IPictureArea } from "./IPictureArea";

/**
 * Draw into an area of the canvas over bars in the renderer's clear colour, and
 * give the renderer back the areas it had.
 *
 * @param renderer The renderer of the canvas.
 * @param area Where to draw, or null for the whole canvas.
 * @param draw Draws the picture.
 */
export function drawPictureArea(
  renderer: IAreaRenderer,
  area: IPictureArea | null,
  draw: () => void,
): void {
  if (area === null) return draw();
  const viewport: THREE.Vector4 = renderer.getViewport(new THREE.Vector4());
  const scissor: THREE.Vector4 = renderer.getScissor(new THREE.Vector4());
  const tested: boolean = renderer.getScissorTest();
  const { x, y, width, height }: IPictureArea = area;
  try {
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setViewport(x, y, width, height);
    renderer.setScissor(x, y, width, height);
    renderer.setScissorTest(true);
    draw();
  } finally {
    renderer.setViewport(viewport);
    renderer.setScissor(scissor);
    renderer.setScissorTest(tested);
  }
}

/** The renderer calls that place a picture. */
type IAreaRenderer = Pick<
  THREE.WebGLRenderer,
  | "clear"
  | "getScissor"
  | "getScissorTest"
  | "getViewport"
  | "setScissor"
  | "setScissorTest"
  | "setViewport"
>;
