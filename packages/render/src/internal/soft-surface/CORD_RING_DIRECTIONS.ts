import * as THREE from "three";

import { CORD_RADIAL_SEGMENTS } from "./CORD_RADIAL_SEGMENTS";
import { CORD_RING_SIZE } from "./CORD_RING_SIZE";

/** The cosine and sine of each cord ring vertex, seam vertex repeated. */
export const CORD_RING_DIRECTIONS: readonly THREE.Vector2[] = Array.from(
  { length: CORD_RING_SIZE },
  (_, side: number): THREE.Vector2 => {
    const angle: number = (side / CORD_RADIAL_SEGMENTS) * Math.PI * 2;
    return new THREE.Vector2(-Math.cos(angle), Math.sin(angle));
  },
);
