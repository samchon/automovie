import type * as THREE from "three";

import type { IAutoMovieRenderPixelPoint } from "../../scene/viewer/IAutoMovieRenderPixelPoint";

/**
 * Give an orthographic camera the picture of a pixel chart at a scale.
 *
 * @param camera The camera whose sides change; its projection is not updated.
 * @param width Picture width, pixels.
 * @param height Picture height, pixels.
 * @param pitch Metres for each pixel.
 * @param principal Where the camera's axis meets the picture, in pixels from
 *   its top left corner; the middle when absent.
 */
export function setMetricFrustum(
  camera: THREE.OrthographicCamera,
  width: number,
  height: number,
  pitch: number,
  principal: IAutoMovieRenderPixelPoint = { x: width / 2, y: height / 2 },
): void {
  camera.left = -principal.x * pitch;
  camera.right = (width - principal.x) * pitch;
  camera.top = principal.y * pitch;
  camera.bottom = (principal.y - height) * pitch;
}
