import { AutoMovieRenderThreeKind } from "@automovie/render";

import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import type { IPictureArea } from "./IPictureArea";

/**
 * Place the picture of a camera whose projection fits no other shape: the
 * largest area of its own aspect in the middle of the canvas.
 *
 * @param viewed The camera and its owner's resizer.
 * @param width Canvas width, CSS pixels.
 * @param height Canvas height, CSS pixels.
 * @returns The area, or null when the picture fills the canvas, as it does for
 *   a camera that takes the canvas's shape, by its class or by its owner.
 */
export function planPictureArea(
  viewed: AutoMovieViewerDisplay.IViewportCamera,
  width: number,
  height: number,
): IPictureArea | null {
  const { camera } = viewed;
  if (
    viewed.resize !== undefined ||
    AutoMovieRenderThreeKind.isPerspectiveCamera(camera) ||
    AutoMovieRenderThreeKind.isOrthographicCamera(camera)
  )
    return null;
  const matrix: number[] = camera.projectionMatrix.elements;
  // A projection turned on its side scales by other numbers of the matrix.
  if (matrix[0] === 0 || matrix[5] === 0) return null;
  const aspect: number = Math.abs(matrix[5]! / matrix[0]!);
  const fitted: { width: number; height: number } =
    width > height * aspect
      ? { width: height * aspect, height }
      : { width, height: width / aspect };
  return {
    x: (width - fitted.width) / 2,
    y: (height - fitted.height) / 2,
    ...fitted,
  };
}
