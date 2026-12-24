import type * as THREE from "three";

/** One segment from a joint to the next of the pose overlay, rewritten on every update. */
export interface IBoneLink {
  /** World positions of its two ends, or `null` while the body has no pose. */
  ends(): readonly [THREE.Vector3, THREE.Vector3] | null;

  /** Its drawn line, whose bounding sphere follows the ends. */
  readonly line: THREE.Line;

  /** The position attribute of the line, two world-metre points. */
  readonly position: THREE.BufferAttribute;
}
