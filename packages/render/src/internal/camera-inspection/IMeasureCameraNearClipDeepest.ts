import { Vector3 } from "three";

/**
 * The deepest near-plane crossing found so far: its depth, world point and
 * whether an opaque surface makes it.
 */
export interface IMeasureCameraNearClipDeepest {
  depth: number;
  point: Vector3;
  opaque: boolean;
}
