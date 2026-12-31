import type * as THREE from "three";

/** The sampled slot state a written matrix encodes, and its culling reach. */
export interface ISlotExceptionPlacement {
  /** Authored offset x the matrix encodes. */
  readonly x: number;

  /** Authored offset y the matrix encodes. */
  readonly y: number;

  /** Authored offset z the matrix encodes. */
  readonly z: number;

  /** Authored facing offset the matrix encodes, in degrees. */
  readonly facingOffsetDeg: number;

  /** Snapshot the sampled rotation, including the absence of a tilt. */
  readonly tiltX: number | undefined;
  readonly tiltY: number | undefined;
  readonly tiltZ: number | undefined;
  readonly tiltW: number | undefined;

  /** Motion in the group that carries the member, absent where nothing does. */
  readonly carry?: THREE.Matrix4 | undefined;

  /** Whether the matrix is written at unit or zero scale. */
  readonly present: boolean;

  /** Distance from the chunk center, or zero when absent. */
  readonly radius: number;
}
