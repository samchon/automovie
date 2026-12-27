import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IAutoMovieRenderSoftPropView } from "../../scene/geometry/IAutoMovieRenderSoftPropView";

/**
 * The distance, metres, that a drawn cord may leave its round section and its
 * curve: half a pixel where the cord is nearest to the camera.
 *
 * Without a view it is half a pixel of a cord that is 200 pixels wide.
 *
 * @param points Coordinates of the particles, metres.
 * @param radius The largest radius, metres.
 */
export function measureCordError(
  points: readonly number[],
  radius: number,
  view: IAutoMovieRenderSoftPropView | undefined,
): number {
  if (view === undefined) return radius / 200;
  const { camera, height }: IAutoMovieRenderSoftPropView = view;
  const e: readonly number[] = camera.matrixWorld.elements;
  let nearest: number = Infinity;
  for (let i: number = 0; i < points.length; i += 3)
    nearest = Math.min(
      nearest,
      AutoMovieGeometryMath.hypot(points[i]! - e[12]!, points[i + 1]! - e[13]!, points[i + 2]! - e[14]!),
    );
  // A parallel projection draws every distance at the same size.
  const depth: number =
    camera.projectionMatrix.elements[11] === 0
      ? 1
      : Math.max(nearest - radius, camera.near);
  return depth / (camera.projectionMatrix.elements[5]! * height);
}
