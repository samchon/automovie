import type * as THREE from "three";

/**
 * Number of the sub-frame sample that is being drawn, 0 for a picture of one.
 *
 * A pattern that stands still over the pixels stays in the mean of the samples, so
 * each sample turns it by this number. The value is a typed array of one number:
 * three.js copies the uniforms of its programs for each material and keeps the
 * reference to such an array, so that one write reaches every material.
 */
export const FILM_SAMPLE_UNIFORM: THREE.IUniform<Float32Array> = {
  value: new Float32Array(1),
};
