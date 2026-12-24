import type * as THREE from "three";

/** One bone's rotation from its bind to its pose, with a chosen sign. */
export interface IBoneTurn {
  /** The bone itself. */
  readonly bone: THREE.Bone;

  /** Its first slot in the skeleton, or -1 for a bone that only carries. */
  readonly slot: number;

  /** Place of the bone whose side this one takes, or -1 for the first. */
  readonly above: number;

  /** Inverse of the bone's rotation at bind. */
  readonly rest: THREE.Quaternion;

  /** The rotation from bind to pose, a unit quaternion. */
  readonly turn: THREE.Quaternion;
}
