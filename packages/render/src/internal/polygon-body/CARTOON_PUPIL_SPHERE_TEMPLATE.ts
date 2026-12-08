import type * as THREE from "three";

import { createClosedSphereGeometry } from "../soft-surface/createClosedSphereGeometry";

/**
 * Pre-validated closed unit sphere template `(1, 10, 6)` cloned per cartoon
 * pupil via `BufferGeometry.clone()` (`three.js` r187
 * `src/core/BufferGeometry.js`, MIT) so face rebuilds avoid repeating sphere
 * tessellation and triangle degeneracy checks.
 */
export const CARTOON_PUPIL_SPHERE_TEMPLATE: THREE.SphereGeometry =
  createClosedSphereGeometry(1, 10, 6);
