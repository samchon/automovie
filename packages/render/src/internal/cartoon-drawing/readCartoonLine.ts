import type { IAutoMovieRenderStyleCartoon } from "@automovie/interface";
import * as THREE from "three";

import { isOrthographicCamera } from "../three-kinds/isOrthographicCamera";
import { isPerspectiveCamera } from "../three-kinds/isPerspectiveCamera";
import { CARTOON_TONES } from "./CARTOON_TONES";

/**
 * Read how wide a style's line is in a view, for every program that measures by
 * it: the width in pixels, the stroke in metres, and the metres that a pixel spans
 * on a subject as `z + w × depth`.
 *
 * @param camera The camera.
 * @param height Height of the viewport, pixels.
 * @param line The line, or null for a style that simplifies without drawing one.
 */
export function readCartoonLine(
  camera: THREE.Camera,
  height: number,
  line: IAutoMovieRenderStyleCartoon["line"],
): THREE.Vector4 {
  // The projection already includes the tile. Only the author's share needs
  // the uncropped height, measured in actual raster samples in both cases.
  const { elements }: THREE.Matrix4 = camera.projectionMatrix;
  const view = isPerspectiveCamera(camera) || isOrthographicCamera(camera)
    ? camera.view
    : null;
  const full: number = view?.enabled
    ? height * view.fullHeight / view.height
    : height;
  const pixel: number = 2 / (elements[5]! * height);
  const perspective: boolean = elements[15] === 0;
  return new THREE.Vector4(
    (line?.width ?? CARTOON_TONES.width) * full,
    line?.stroke ?? UNBOUND,
    perspective ? 0 : pixel,
    perspective ? pixel : 0,
  );
}

/** A stroke that no subject reaches, metres. */
const UNBOUND: number = 1e9;
