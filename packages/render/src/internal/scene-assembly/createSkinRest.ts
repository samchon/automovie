import * as THREE from "three";

import type { ISkinRest } from "./ISkinRest";
import { computeSparseMorphTextureSize } from "./computeSparseMorphTextureSize";

/** Lay (joint, weight) pairs into a texture, two in each texel. */
export function createSkinRest(pairs: readonly number[]): ISkinRest {
  const [width, height]: readonly [number, number] =
    computeSparseMorphTextureSize(Math.ceil(pairs.length / 4));
  const values: Float32Array = new Float32Array(width * height * 4);
  values.set(pairs);
  const texture: THREE.DataTexture = new THREE.DataTexture(
    values,
    width,
    height,
    THREE.RGBAFormat,
    THREE.FloatType,
  );
  texture.needsUpdate = true;
  return {
    pairs: values,
    texture,
    dispose: (): void => texture.dispose(),
  };
}
