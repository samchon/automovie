import type * as THREE from "three";

/** A vertex attribute the CPU pose reads: owned or interleaved. */
export type SkinPoseAttribute =
  | THREE.BufferAttribute
  | THREE.InterleavedBufferAttribute;
