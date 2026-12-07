import type * as THREE from "three";

/**
 * One bone-to-parent-bone segment of the pose overlay, rewritten from the two
 * bones' world positions on every update.
 */
export interface IBoneLink {
  /** Parent bone at the segment's first end. */
  parent: THREE.Bone;

  /** Child bone at the segment's second end. */
  bone: THREE.Bone;

  /** Owned two-point line geometry whose bounding sphere follows the ends. */
  geometry: THREE.BufferGeometry;

  /** The geometry's position attribute, two world-metre points. */
  position: THREE.BufferAttribute;
}
