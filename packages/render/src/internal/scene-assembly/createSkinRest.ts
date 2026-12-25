import { AutoMovieFilmMorphLayoutOperations } from "@automovie/film";
import * as THREE from "three";

import type { ISkinRest } from "./ISkinRest";
import { createTableTexture } from "./createTableTexture";

/** Lay (joint, weight) pairs into a texture, two in each texel. */
export function createSkinRest(pairs: readonly number[]): ISkinRest {
  const size: readonly [number, number, number] =
    AutoMovieFilmMorphLayoutOperations.size(Math.ceil(pairs.length / 4));
  const values: Float32Array = new Float32Array(
    size[0] * size[1] * size[2] * 4,
  );
  values.set(pairs);
  const texture: THREE.DataArrayTexture =
    createTableTexture(values, size, THREE.RGBAFormat, THREE.FloatType);
  return {
    pairs: values,
    texture,
    dispose: (): void => texture.dispose(),
  };
}
