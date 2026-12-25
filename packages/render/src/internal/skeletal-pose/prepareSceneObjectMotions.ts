import { AutoMovieGeometryKeyframesOperations } from "@automovie/geometry";
import type { IAutoMovieClip } from "@automovie/interface";
import * as THREE from "three";

import { applySampledObjectMotion } from "./applySampledObjectMotion";

/**
 * Apply a shot's object clips under the engine's per-channel authority rule.
 * A future-only channel writes nothing. As with {@link prepareObjectMotion}, a
 * stateful host must restore staged bases before each seek/frame when no
 * active authority should leave the staged value visible. Samples write
 * parent-local transform fields, so their coordinate frame must match each
 * resolved target.
 */
export function prepareSceneObjectMotions(
  clips: readonly IAutoMovieClip[],
): (
  t: number,
  resolve: (node: string) => THREE.Object3D | undefined,
) => void {
  const sampler: AutoMovieGeometryKeyframesOperations.ISampleClipSequence =
    AutoMovieGeometryKeyframesOperations.prepareSampleClipSequence(clips);
  return (
    t: number,
    resolve: (node: string) => THREE.Object3D | undefined,
  ): void => {
    applySampledObjectMotion(sampler.sample(t), resolve);
  };
}
