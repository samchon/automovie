import { AutoMovieRenderThreeKind } from "@automovie/render";
import type * as THREE from "three";

/**
 * Tell why a camera can draw no picture: its place or its projection flattens
 * space.
 *
 * @param camera The camera, its place in the world current.
 * @returns The reason, or null for a camera that can draw.
 */
export function refuseCamera(camera: THREE.Camera): string | null {
  const name: string = camera.name === ""
    ? "The camera"
    : `The camera "${camera.name}"`;
  for (const [part, flat] of [
    ["place in the world", camera.matrixWorld.determinant() === 0],
    [
      "projection",
      dividesByZero(camera) || camera.projectionMatrix.determinant() === 0,
    ],
  ] as const)
    if (flat)
      return `${name} cannot draw: its ${part} flattens space, as a scale or a picture size of 0 does.`;
  return null;
}

/** Whether the lens of a camera has a size of 0 that its projection divides by. */
function dividesByZero(camera: THREE.Camera): boolean {
  if (AutoMovieRenderThreeKind.isPerspectiveCamera(camera))
    return [
      camera.fov,
      camera.aspect,
      camera.zoom,
      camera.far - camera.near,
    ].includes(0);
  if (AutoMovieRenderThreeKind.isOrthographicCamera(camera))
    return [
      camera.right - camera.left,
      camera.top - camera.bottom,
      camera.zoom,
      camera.far - camera.near,
    ].includes(0);
  return false;
}
