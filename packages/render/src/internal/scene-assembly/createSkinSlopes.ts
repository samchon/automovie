import { AutoMovieFilmMorphLayoutOperations } from "@automovie/film";
import type { AutoMovieGeometrySkinning } from "@automovie/geometry";
import * as THREE from "three";

import type { ISkinSlopes } from "./ISkinSlopes";
import { createTableTexture } from "./createTableTexture";

/**
 * Lay the slopes of a skin's weights into a texture for one shape at rest, one
 * joint of one vertex in each texel: the slope in 1/m, xyz, and the joint.
 *
 * @param positions The source vertices at rest, xyz in metres.
 */
export function createSkinSlopes(
  { joints, write }: AutoMovieGeometrySkinning.ISkinSlopeLayout,
  positions: ArrayLike<number>,
): ISkinSlopes {
  const size: readonly [number, number, number] =
    AutoMovieFilmMorphLayoutOperations.size(joints.length);
  const values: Float32Array = new Float32Array(
    4 * size[0] * size[1] * size[2],
  );
  write(positions, values);
  const texture: THREE.DataArrayTexture =
    createTableTexture(values, size, THREE.RGBAFormat, THREE.FloatType);
  return {
    texture,
    write: (places: ArrayLike<number>): void => {
      write(places, values);
      texture.needsUpdate = true;
    },
    dispose: (): void => texture.dispose(),
  };
}
