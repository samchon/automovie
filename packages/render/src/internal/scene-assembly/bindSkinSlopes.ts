import type { AutoMovieGeometrySkinning } from "@automovie/geometry";
import * as THREE from "three";

import type { ISkinSlopes } from "./ISkinSlopes";

/**
 * Give a drawn piece of a skin the slopes of its weights.
 *
 * `skinSlope` holds the texels of each vertex. `skinHome` is the place at rest
 * that the slopes belong to: the piece's own positions, which stay as they are
 * when a contact gives its copy of the piece others.
 */
export function bindSkinSlopes(
  geometry: THREE.BufferGeometry,
  { ranges }: AutoMovieGeometrySkinning.ISkinSlopeLayout,
  slopes: ISkinSlopes,
): void {
  const sources: Int32Array | undefined = geometry.userData
    .automovieSourceVertices as Int32Array | undefined;
  const places: Float32Array = sources === undefined
    ? ranges
    : new Float32Array(2 * sources.length);
  sources?.forEach((vertex: number, local: number): void => {
    places[2 * local] = ranges[2 * vertex]!;
    places[2 * local + 1] = ranges[2 * vertex + 1]!;
  });
  geometry.setAttribute("skinSlope", new THREE.BufferAttribute(places, 2));
  geometry.setAttribute("skinHome", geometry.getAttribute("position"));
  geometry.userData.automovieSkinSlopes = slopes;
  geometry.addEventListener("dispose", slopes.dispose);
}
