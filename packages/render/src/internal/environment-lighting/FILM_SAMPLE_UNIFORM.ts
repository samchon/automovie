import type * as THREE from "three";

/**
 * Number of the sub-frame sample that is being drawn and how many the picture has,
 * 0 of 1 for a picture of one.
 *
 * A pattern that stands still over the pixels stays in the mean of the samples, so
 * each sample turns it by its number. The picture is that mean, so its samples also
 * share the points that a picture of one takes alone. The value is a typed array:
 * three.js copies the uniforms of its programs for each material and keeps the
 * reference to such an array, so that one write reaches every material.
 */
export const FILM_SAMPLE_UNIFORM: THREE.IUniform<Float32Array> = {
  value: Float32Array.of(0, 1),
};
